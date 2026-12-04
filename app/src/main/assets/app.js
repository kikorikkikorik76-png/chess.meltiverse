const $ = id => document.getElementById(id);
const SYM = {k:'♚',q:'♛',r:'♜',b:'♝',n:'♞',p:'♟'};
const LINES = 6, DEPTH = 60; // 30 ходов = 60 полуходов
let G = null, token = 0;
$('mode').onchange = () => { const t = $('mode').value === 'two'; $('twoOpts').classList.toggle('hide', !t); $('botOpts').classList.toggle('hide', t); };
$('play').onclick = () => {
  const mode = $('mode').value;
  G = {mode, level: +$('level').value, me: $('color').value, flip: mode === 'two' && $('flip').value === '1',
       hist: [], s: E.start(), sel: null, tm: null, last: [], over: null, msg: ''};
  $('menu').classList.add('hide'); $('game').classList.remove('hide');
  newTurn();
};
$('back').onclick = () => { token++; G = null; $('game').classList.add('hide'); $('menu').classList.remove('hide'); };
$('flipBtn').onclick = () => { G.flip = !G.flip; render(); };
const isBot = () => G.mode === 'bot' && G.s.turn !== G.me;
function newTurn() {
  G.sel = null; G.tm = null; G.over = E.result(G.s);
  startVariations(); render();
  if (!G.over && isBot()) { const t = token; setTimeout(() => {
    if (t !== token) return;
    const a = E.botAction(G.s, G.level, G.hist); if (!a) return;
    if (a.move) doMove(a.move); else doJump(a.jump.sq, a.jump.target, 'Бот прыгнул во времени!');
  }, 350); }
}
// Фоновый расчёт вариаций маленькими порциями, чтобы интерфейс не лагал
function startVariations() {
  const t = ++token, h = G.hist;
  const from = Math.max(0, h.length - DEPTH), root = h.length ? h[from] : G.s;
  const mk = r => Array.from({length: LINES}, () => [r]);
  G.fut = mk(G.s); G.alt = h.length ? mk(root) : [];
  if (G.over) return;
  const queue = G.fut.concat(G.alt); let i = 0;
  (function tick() {
    if (t !== token) return;
    const end = Date.now() + 12;
    while (i < queue.length && Date.now() < end) {
      const line = queue[i], next = line.length <= DEPTH ? E.varStep(line[line.length-1]) : null;
      if (next) line.push(next); else i++;
    }
    if (G.tm) { setupSlider(false); render(); }
    if (i < queue.length) setTimeout(tick, 30);
  })();
}
function doMove(m) { G.hist.push(G.s); G.s = E.apply(G.s, m); G.last = [m.from, m.to]; G.msg = ''; newTurn(); }
function doJump(sq, target, msg) {
  const r = E.jump(G.s, sq, target); if (!r) return;
  G.hist.push(G.s); G.s = r.state; G.last = [sq]; G.msg = msg + (r.eaten ? ' Съедено: ' + SYM[r.eaten.t] : ''); newTurn();
}
// список позиций для текущей вкладки
function options() {
  const t = G.tm;
  if (t.tab === 'past') return G.hist;
  const line = (t.tab === 'fut' ? G.fut : G.alt)[t.line];
  return line ? line.slice(1) : [];
}
function setupSlider(reset) {
  const t = G.tm, n = options().length, sl = $('slider');
  sl.min = 0; sl.max = Math.max(0, n - 1);
  if (reset) t.i = t.tab === 'past' ? Math.max(0, n - 2) : Math.min(1, Math.max(0, n - 1));
  sl.value = t.i;
}
$('tm').onclick = () => { G.tm = {tab: G.hist.length ? 'past' : 'fut', line: 0, i: 0}; $('line').value = 0; setupSlider(true); render(); };
document.querySelectorAll('[data-tab]').forEach(b => b.onclick = () => { G.tm.tab = b.dataset.tab; setupSlider(true); render(); });
$('line').innerHTML = Array.from({length: LINES}, (_, i) => `<option value="${i}">Вариация ${i+1}</option>`).join('');
$('line').onchange = () => { G.tm.line = +$('line').value; setupSlider(true); render(); };
$('slider').oninput = () => { G.tm.i = +$('slider').value; render(); };
$('cancel').onclick = () => { G.tm = null; render(); };
$('go').onclick = () => {
  const target = options()[G.tm.i]; if (!target) return;
  const r = E.jump(G.s, G.sel, target); if (!r) return;
  if (r.eaten && r.eaten.t === 'k' && r.eaten.c === G.s.turn && !confirm('Фигура съест своего короля, и ты проиграешь. Прыгнуть?')) return;
  doJump(G.sel, target, 'Прыжок во времени!');
};
function click(i) {
  if (G.over || isBot() || G.tm) return;
  const p = G.s.b[i];
  if (G.sel !== null) {
    const ms = E.moves(G.s).filter(m => m.from === G.sel && m.to === i);
    if (ms.length) {
      let m = ms[0];
      if (m.promo) { const c = (prompt('Превращение: q ферзь, r ладья, b слон, n конь', 'q') || 'q').toLowerCase(); m = ms.find(x => x.promo === c) || m; }
      return doMove(m);
    }
  }
  G.sel = p && p.c === G.s.turn && G.sel !== i ? i : null; render();
}
function render() {
  let shown = G.s, preview = null;
  if (G.tm) {
    const target = options()[G.tm.i];
    if (target) { preview = E.jump(G.s, G.sel, target); shown = preview ? preview.state : target; }
    document.querySelectorAll('[data-tab]').forEach(b => { b.classList.toggle('on', b.dataset.tab === G.tm.tab); b.disabled = b.dataset.tab !== 'fut' && !G.hist.length; });
    $('line').classList.toggle('hide', G.tm.tab === 'past');
    const n = options().length, i = G.tm.i;
    let text = !target ? 'Вариация ещё считается…' : G.tm.tab === 'past' ? `Назад на ${n - i} полуход(ов)` :
      G.tm.tab === 'fut' ? `Вперёд на ${i + 1} из ${n} полуходов` : `Прошлая вариация: полуход ${i + 1} из ${n}`;
    if (target && !preview) text += ' · сюда прыгнуть нельзя (король под шахом или ничего не изменится)';
    else if (preview && preview.eaten) text += ' · съест ' + SYM[preview.eaten.t] + (preview.eaten.c === G.s.turn ? ' (свою)' : ' (чужую)');
    $('info').textContent = text; $('go').disabled = !preview;
  }
  document.querySelector('.tp').classList.toggle('hide', !G.tm);
  $('tm').disabled = G.sel === null || !!G.tm || !!G.over;
  const flipped = G.mode === 'bot' ? (G.me === 'b') !== G.flip : G.flip && G.s.turn === 'b';
  const legal = G.sel !== null && !G.tm ? E.moves(G.s).filter(m => m.from === G.sel) : [];
  const bd = $('board'); bd.innerHTML = '';
  for (let n = 0; n < 64; n++) {
    const i = flipped ? 63 - n : n, p = shown.b[i], d = document.createElement('div');
    d.className = 'c ' + (((i >> 3) + (i & 7)) % 2 ? 'd' : 'l');
    if (p) { const s = document.createElement('span'); s.className = p.c; s.textContent = SYM[p.t] + '︎'; d.appendChild(s); }
    if (i === G.sel) d.classList.add(preview && preview.eaten ? 'eat' : 'sel');
    else if (!G.tm && G.last.includes(i)) d.classList.add('last');
    if (legal.some(m => m.to === i)) { d.classList.add('dot'); if (p) d.classList.add('full'); }
    d.dataset.sq = i; d.onclick = () => click(i); bd.appendChild(d);
  }
  const name = c => c === 'w' ? 'белые' : 'чёрные';
  $('status').textContent = G.over ? (G.over.winner ? `Победили ${name(G.over.winner)}: ${G.over.why}` : `Ничья: ${G.over.why}`)
    : (G.msg ? G.msg + ' · ' : '') + (isBot() ? 'Бот думает…' : `Ходят ${name(G.s.turn)}`) + (E.inCheck(G.s, G.s.turn) ? ' · шах!' : '');
  $('flipBtn').textContent = G.mode === 'two' ? `Переворот: ${G.flip ? 'вкл' : 'выкл'}` : 'Перевернуть доску';
}

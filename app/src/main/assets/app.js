const $ = id => document.getElementById(id);
const LINES = 12, DEPTH = 240; // 120 ходов = 240 полуходов
const VAL = {p:1,n:3,b:3,r:5,q:9,k:0};
let G = null, token = 0, tab = 'home', pick = {bot:0, color:'w', flip:true};

// ---------- звук и эффекты ----------
let ac = null;
function sound(kind) {
  if (!P.sound) return;
  try {
    ac = ac || new AudioContext();
    const notes = {move:[330], eat:[220,150], jump:[200,300,450,700,1000], win:[523,659,784,1046], lose:[300,240,180], tap:[500], check:[700,700]}[kind];
    notes.forEach((f, i) => { const o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime + i * .08; o.type = kind === 'jump' ? 'sawtooth' : 'triangle'; o.frequency.value = f; g.gain.setValueAtTime(.09, t); g.gain.exponentialRampToValueAtTime(.001, t + .14); o.connect(g); g.connect(ac.destination); o.start(t); o.stop(t + .15); });
  } catch (e) {}
}
const buzz = n => { try { navigator.vibrate && navigator.vibrate(n); } catch (e) {} };
let tt; function toast(m) { $('toast').textContent = m; $('toast').classList.add('show'); clearTimeout(tt); tt = setTimeout(() => $('toast').classList.remove('show'), 2600); }
function modal(html, buttons) {
  $('modal').innerHTML = `<div class="box">${html}${buttons.map((b, i) => `<div class="row"><button class="btn ${i ? '' : 'on'}" data-m="${i}">${b[0]}</button></div>`).join('')}</div>`;
  $('modal').classList.add('show');
  $('modal').querySelectorAll('[data-m]').forEach(el => el.onclick = () => { closeModal(); const f = buttons[el.dataset.m][1]; f && f(); });
}
const closeModal = () => $('modal').classList.remove('show');
let sky = [];
function stars() {
  const c = $('stars'); c.width = innerWidth; c.height = innerHeight;
  sky = Array.from({length:130}, () => ({x:Math.random()*c.width, y:Math.random()*c.height, r:Math.random()*1.5+.2, v:Math.random()*.25+.05, p:Math.random()*7}));
}
let beat = 0;
(function twinkle() {
  const c = $('stars'), x = c.getContext('2d'); beat += .03; x.clearRect(0, 0, c.width, c.height);
  for (const s of sky) { s.y = (s.y + s.v) % c.height; x.fillStyle = `rgba(210,225,255,${.25 + .35 * Math.abs(Math.sin(beat + s.p))})`; x.beginPath(); x.arc(s.x, s.y, s.r, 0, 7); x.fill(); }
  setTimeout(() => requestAnimationFrame(twinkle), 60);
})();

// ---------- меню ----------
function on(sel, fn) { $('screen').querySelectorAll(sel).forEach(el => el.onclick = () => { sound('tap'); fn(el); }); }
function header() {
  $('top').innerHTML = `<div class="logo">chess.meltiverse</div><div class="chip">🔥 ${P.stats.streak}</div><div class="chip">💎 ${P.coins}</div><div class="chip">⭐ ${level()}</div>`;
}
const NAV = [['home',icon('planet'),'Главная'],['bots',icon('swords'),'Играть'],['puzzles',icon('puzzle'),'Задачи'],['shop',icon('bag'),'Лавка'],['profile',icon('user'),'Профиль']];
function go(t) {
  token++; G = null; tab = t; closeModal(); header();
  $('nav').style.display = 'flex';
  $('nav').innerHTML = NAV.map(n => `<button data-n="${n[0]}" class="${n[0] === t ? 'on' : ''}"><span>${n[1]}</span>${n[2]}</button>`).join('');
  $('nav').querySelectorAll('button').forEach(b => b.onclick = () => { sound('tap'); go(b.dataset.n); });
  const s = $('screen'); s.classList.remove('timing'); s.style.animation = 'none'; s.offsetHeight; s.style.animation = '';
  SCREENS[t](); scrollTo(0, 0);
}
const card = (id, ic, title, sub, cls = '') => `<button class="card ${cls}" data-id="${id}"><div class="ico orb">${ic}</div><div class="t"><b>${title}</b><small>${sub}</small></div><div>›</div></button>`;
const SCREENS = {
  home() {
    const g = giftState(), next = BOTS.findIndex((_, i) => !P.beaten.includes(i)), bi = next < 0 ? 7 : next;
    $('screen').innerHTML = `<div class="banner">${LOGO}<h1>MELTIVERSE</h1><p>шахматы, где время — тоже фигура</p></div>` +
      (P.saved ? card('resume','▶️','Продолжить партию', P.saved.mode === 'bot' ? 'против: ' + BOTS[P.saved.bot].name : 'вдвоём','hero') : '') +
      `<button class="card hero" data-id="next">${avatar(BOTS[bi])}<div class="t"><b>Играть</b><small>Следующий соперник: ${BOTS[bi].name} · ${BOTS[bi].elo}</small></div></button>` +
      (g.ready ? card('gift','🎁',`Подарок дня ${g.day}`, `Забрать +${g.amount} 💎`) : '') +
      `<div class="grid"><button class="tile" data-id="bots"><div class="ico" style="margin:auto">🤖</div><b>Боты</b><small>8 жителей вселенных</small></button><button class="tile" data-id="two"><div class="ico" style="margin:auto">👥</div><b>Вдвоём</b><small>на одном телефоне</small></button></div>` +
      '<h2>Квесты на сегодня</h2>' + quests().map((q, i) => { const d = QUESTS.find(x => x[0] === q.id), done = q.n >= d[2];
        return `<button class="card" data-id="q${i}"><div class="ico">${q.got ? '✅' : done ? '🎉' : '📜'}</div><div class="t"><b>${d[1]}</b><div class="bar"><i style="width:${Math.min(100, q.n/d[2]*100)}%"></i></div><small>${Math.min(q.n,d[2])}/${d[2]} · ${q.got ? 'получено' : done ? 'нажми, чтобы забрать' : '+' + d[3] + ' 💎'}</small></div></button>`; }).join('') +
      card('rules','📖','Как работает время','Правила машины времени');
    on('[data-id]', el => { const id = el.dataset.id;
      if (id === 'resume') resume(); else if (id === 'next') { pick.bot = bi; go('bots'); } else if (id === 'bots') go('bots'); else if (id === 'two') twoMenu(); else if (id === 'rules') rules();
      else if (id === 'gift') { P.coins += g.amount; P.days = g.day; P.lastGift = dayKey(); checkAwards(); save(); sound('win'); go('home'); toast(`🎁 +${g.amount} 💎`); }
      else { const q = quests()[+id[1]], d = QUESTS.find(x => x[0] === q.id); if (!q.got && q.n >= d[2]) { q.got = true; P.coins += d[3]; P.xp += d[3]; save(); sound('win'); go('home'); toast(`+${d[3]} 💎`); } }
    });
  },
  bots() {
    const b = BOTS[pick.bot];
    $('screen').innerHTML = `<div class="card">${avatar(b)}<div class="t"><b>${b.name} · ${b.elo}</b><small>«${b.say[0]}»<br>${b.jump == null ? 'Не умеет прыгать во времени' : 'Прыгает во времени'}</small></div></div>
      <div class="row">${[['w','⚪ Белые'],['r','🎲 Случай'],['b','⚫ Чёрные']].map(c => `<button class="btn ${pick.color === c[0] ? 'on' : ''}" data-c="${c[0]}">${c[1]}</button>`).join('')}</div>
      <div class="row"><button class="btn on" id="start">В бой!</button></div><h2>Соперники</h2>
      <div class="grid">${BOTS.map((x, i) => `<button class="tile ${i === pick.bot ? 'on' : ''}" data-b="${i}">${avatar(x)}<b>${x.name}</b><small>${x.elo} ${P.beaten.includes(i) ? '· ✅ побеждён' : ''}</small></button>`).join('')}</div>`;
    on('[data-b]', el => { pick.bot = +el.dataset.b; const y = scrollY; SCREENS.bots(); scrollTo(0, y); });
    on('[data-c]', el => { pick.color = el.dataset.c; SCREENS.bots(); });
    on('#start', () => newGame({mode:'bot', bot:pick.bot, me: pick.color === 'r' ? (Math.random() < .5 ? 'w' : 'b') : pick.color, flip:false}));
  },
  puzzles() {
    $('screen').innerHTML = `<div class="card"><div class="ico">🧩</div><div class="t"><b>Задачи времени</b><small>Обычного мата в 1 ход нет. Найди прыжок, который ставит мат за белых.</small><div class="bar"><i style="width:${P.solved.length/PUZZLES.length*100}%"></i></div><small>${P.solved.length} из ${PUZZLES.length}</small></div></div>
      <div class="pz">${PUZZLES.map((_, i) => `<button class="tile ${P.solved.includes(i) ? 'on' : ''}" data-p="${i}">${P.solved.includes(i) ? '✅' : i + 1}</button>`).join('')}</div>`;
    on('[data-p]', el => puzzle(+el.dataset.p));
  },
  shop() {
    const sec = (title, obj, key, preview) => `<h2>${title}</h2><div class="grid">${Object.entries(obj).map(([id, x]) => `<button class="tile ${P[key] === id ? 'on' : ''}" data-k="${key}" data-i="${id}">${preview(id, x)}<b>${x.name}</b><small>${P[key] === id ? 'выбрано' : P.own.includes(id) ? 'выбрать' : x.price + ' 💎'}</small></button>`).join('')}</div>`;
    const sw = x => `<div style="height:46px;border-radius:10px;background:conic-gradient(${x.d} 25%,${x.l} 0 50%,${x.d} 0 75%,${x.l} 0) 0 0/46px 46px"></div>`;
    $('screen').innerHTML = sec('Доски', BOARDS, 'board', (_, x) => sw(x)) + sec('Фигуры', SETS, 'set', id => `<div style="display:flex;justify-content:center;height:46px">${['k','n'].map((t, i) => pieceSVG(t, 'wb'[i], id).replace('<svg', '<svg width="46"')).join('')}</div>`);
    on('[data-k]', el => { const k = el.dataset.k, id = el.dataset.i, x = (k === 'board' ? BOARDS : SETS)[id];
      const use = () => { P[k] = id; save(); theme(); const y = scrollY; go('shop'); scrollTo(0, y); };
      if (P.own.includes(id)) use(); else if (P.coins < x.price) toast('Не хватает 💎'); else modal(`<h3>${x.name}</h3><p>Купить за ${x.price} 💎?</p>`, [['Купить', () => { P.coins -= x.price; P.own.push(id); sound('win'); use(); }], ['Отмена']]);
    });
  },
  profile() {
    const s = P.stats;
    $('screen').innerHTML = `<div class="card hero"><div class="ico">🧑‍🚀</div><div class="t"><b>${rank()}</b><small>Уровень ${level()} · ${P.xp} опыта</small><div class="bar"><i style="width:${levelPart()*100}%"></i></div></div></div>
      <div class="grid">${[['Партий',s.games],['Побед',s.wins],['Поражений',s.losses],['Ничьих',s.draws],['Лучшая серия',s.best],['Прыжков',s.jumps],['Съедено временем',s.eats],['Задач',s.puzzles]].map(x => `<div class="tile"><b style="font-size:22px">${x[1]}</b><small>${x[0]}</small></div>`).join('')}</div>
      <h2>Награды ${P.awards.length}/${AWARDS.length}</h2><div class="grid">${AWARDS.map(a => `<div class="tile ${P.awards.includes(a[0]) ? 'on' : 'lock'}"><div style="font-size:28px">${a[1]}</div><small>${a[2]}</small></div>`).join('')}</div>
      <h2>Настройки</h2><div class="row"><button class="btn" id="snd">Звук: ${P.sound ? 'вкл' : 'выкл'}</button></div><div class="row"><button class="btn" id="reset">Сбросить прогресс</button></div>`;
    on('#snd', () => { P.sound = !P.sound; save(); go('profile'); });
    on('#reset', () => modal('<h3>Стереть всё?</h3>', [['Отмена'], ['Стереть', () => { P = fresh(); save(); theme(); go('home'); }]]));
  }
};
function rules() {
  modal(`<h3>⏳ Машина времени</h3><p style="text-align:left;line-height:1.5">Нажми на свою фигуру, затем «Машина времени».<br><br>Мир переносится в <b>прошлое</b>, в <b>будущую</b> или <b>прошлую вариацию</b>, а выбранная фигура остаётся на своей клетке.<br><br>Кто стоял там в той линии, тот съеден: свой, чужой, даже король.<br><br>Прыжок назад <b>стирает</b> всё, что было после этого момента. Использованный момент 🔒 запирается до конца партии.<br><br>Вариации считаются на 120 ходов: 12 веток в будущее и 12 из прошлого.<br><br>Прыжок тратит ход. Оставить своего короля под шахом нельзя.</p>`, [['Понятно']]);
}
function twoMenu() {
  modal('<h3>👥 Вдвоём</h3><p class="dim">Переворачивать доску после каждого хода?</p>', [['🔄 С переворотом', () => newGame({mode:'two', flip:true})], ['Без переворота', () => newGame({mode:'two', flip:false})], ['Отмена']]);
}

// ---------- партия ----------
function theme() { const b = BOARDS[P.board], r = document.documentElement.style; r.setProperty('--sql', b.l); r.setProperty('--sqd', b.d); }
function newGame(o) {
  token++; G = Object.assign({hist:[], s:E.start(), used:[], sel:null, tm:null, last:[], over:null, say:'', hints:0, done:false}, o);
  if (G.mode === 'bot') G.say = BOTS[G.bot].say[0];
  build(); newTurn();
}
function resume() { const x = P.saved; newGame(JSON.parse(JSON.stringify(x))); }
const unpack = s => ({b: s.b.map(p => p ? {c:p[0], t:p[1], id:+p.slice(2)} : null), turn:s.turn, castle:s.castle, ep:s.ep});
function puzzle(i) {
  const z = PUZZLES[i];
  newGame({mode:'puzzle', pz:i, me:'w', flip:false, s:unpack(z.s), hist:z.h.map(unpack)});
}
function build() {
  $('nav').style.display = 'none'; $('screen').classList.remove('timing');
  $('screen').innerHTML = `<div id="timeline"></div><div class="player" id="p1"></div><div id="board"></div><div class="player" id="p2"></div><div class="center" id="status"></div>
    <div class="row"><button class="btn on" id="tm">⏳ Машина времени</button></div>
    <div class="panel" id="tp"><div class="row">${[['past','Прошлое'],['fut','Будущие вариации'],['alt','Прошлые вариации']].map(x => `<button class="btn" data-tab="${x[0]}">${x[1]}</button>`).join('')}</div>
      <div class="row" id="lines">${Array.from({length:LINES}, (_, i) => `<button class="btn" data-line="${i}">${'αβγδεζηθικλμ'[i]}</button>`).join('')}</div>
      <input type="range" id="slider"><div class="row"><button class="btn" id="prev10">⏪ 10</button><button class="btn" id="prev">◀</button><button class="btn" id="next">▶</button><button class="btn" id="next10">10 ⏩</button></div><div class="center dim" id="info"></div>
      <div class="row"><button class="btn" id="cancel">Отмена</button><button class="btn on" id="jump">Прыгнуть</button></div></div>
    <div class="row" id="tools"><button class="btn" id="hint">💡 Подсказка</button><button class="btn" id="flip">🔄 Доска</button><button class="btn" id="quit">🏠 Меню</button></div>`;
  scrollTo(0, 0);
  on('#tm', () => { G.tm = {tab: G.hist.length ? 'past' : 'fut', line:0, i:0}; setupSlider(true); render(); });
  on('[data-tab]', el => { G.tm.tab = el.dataset.tab; setupSlider(true); render(); });
  on('[data-line]', el => { G.tm.line = +el.dataset.line; setupSlider(true); render(); });
  $('slider').oninput = () => { G.tm.i = +$('slider').value; render(); };
  const step = d => { G.tm.i = Math.max(0, Math.min(options().length - 1, G.tm.i + d)); setupSlider(false); render(); };
  on('#prev', () => step(-1)); on('#next', () => step(1)); on('#prev10', () => step(-10)); on('#next10', () => step(10));
  on('#cancel', () => { G.tm = null; render(); });
  on('#jump', () => {
    const target = options()[G.tm.i]; if (!target) return;
    const r = E.jump(G.s, G.sel, target, G.used); if (!r) return;
    const t = G.tm, spec = {tab:t.tab, i:t.i, from:G.from, line:t.tab === 'alt' ? G.alt[t.line].slice() : null};
    const sq = G.sel, run = () => doJump(sq, target, spec);
    if (r.eaten && r.eaten.t === 'k' && r.eaten.c === G.s.turn) modal('<h3>Это твой король!</h3><p>Если съесть его, ты проиграешь.</p>', [['Отмена'], ['Всё равно прыгнуть', run]]); else run();
  });
  on('#hint', hint); on('#flip', () => { if (G.mode === 'two') { G.flip = !G.flip; toast('Переворот: ' + (G.flip ? 'вкл' : 'выкл')); } else G.rot = !G.rot; render(); });
  on('#quit', () => go(G.mode === 'puzzle' ? 'puzzles' : 'home'));
}
const isBot = () => G.mode !== 'two' && G.s.turn !== G.me;
function newTurn() {
  G.sel = null; G.tm = null; G.mark = null; G.over = E.result(G.s);
  if (!G.over && G.hist.length >= 300) G.over = {winner:null, why:'слишком долгая партия'};
  if (G.mode !== 'puzzle') { P.saved = G.over ? null : JSON.parse(JSON.stringify({mode:G.mode, bot:G.bot, me:G.me, flip:G.flip, s:G.s, hist:G.hist, used:G.used, last:G.last, hints:G.hints})); save(); }
  startVariations(); render(); header();
  if (G.mode === 'puzzle') return;
  const t = token;
  if (G.over) setTimeout(() => t === token && finish(), 700);
  else if (isBot()) setTimeout(() => {
    if (t !== token) return;
    const a = E.botAction(G.s, Object.assign({used:G.used}, BOTS[G.bot]), G.hist); if (!a) return;
    if (a.move) doMove(a.move); else { G.say = 'Прыжок во времени!'; doJump(a.jump.sq, a.jump.target, {tab:'past', i:a.jump.k}); }
  }, 550);
}
// Фоновый расчёт вариаций маленькими порциями, чтобы интерфейс не лагал
function startVariations() {
  const t = ++token, h = G.hist, from = Math.max(0, h.length - DEPTH), root = h.length ? h[from] : G.s;
  const mk = r => Array.from({length:LINES}, () => [r]);
  G.from = from; G.fut = mk(G.s); G.alt = h.length ? mk(root) : [];
  if (G.over || G.mode === 'puzzle') return;
  const queue = G.fut.concat(G.alt), ended = new Set();
  const open = l => l && !ended.has(l) && l.length <= DEPTH;
  setTimeout(function tick() {
    if (t !== token) return;
    const end = Date.now() + 12, watched = () => G.tm && G.tm.tab !== 'past' ? (G.tm.tab === 'fut' ? G.fut : G.alt)[G.tm.line] : null;
    let line, grew = false;
    while (Date.now() < end && (line = open(watched()) ? watched() : queue.find(open))) {
      const n = E.varStep(line[line.length-1]); if (n) { line.push(n); grew = grew || line === watched(); } else ended.add(line);
    }
    if (grew) { setupSlider(false); render(); }
    if (queue.some(open)) setTimeout(tick, 25);
  }, 300);
}
const human = () => G.mode !== 'two' ? G.s.turn === G.me : true;
function react(chance) { if (G.mode === 'bot' && Math.random() < chance) { const l = BOTS[G.bot].say; G.say = l[Math.random() * l.length | 0]; } }
function doMove(m) {
  const mine = human(), taken = G.s.b[m.to] || m.ep;
  if (G.mode === 'puzzle') { const n = E.apply(G.s, m), r = E.result(n); if (!r || r.winner !== 'w') return failPuzzle(); }
  G.hist.push(G.s); G.s = E.apply(G.s, m); G.last = [m.from, m.to]; G.anim = {from:m.from, to:m.to};
  const chk = E.inCheck(G.s, G.s.turn);
  if (mine && G.mode === 'bot') { if (taken) track('captures'); if (chk) track('checks'); }
  sound(chk ? 'check' : taken ? 'eat' : 'move'); if (taken) buzz(25); react(taken || chk ? .7 : .15);
  if (G.mode === 'puzzle') return solved();
  newTurn();
}
function doJump(sq, target, spec) {
  const r = E.jump(G.s, sq, target, G.used); if (!r) return;
  const mine = human();
  if (G.mode === 'puzzle') { const e = E.result(r.state); if (!e || e.winner !== 'w') return failPuzzle(); }
  const mover = G.s.turn;
  G.hist = E.travelHistory(G.hist, G.s, spec); G.used.push(...r.marks); G.s = r.state; G.last = [sq]; G.anim = null;
  if (mine && G.mode === 'bot') { track('jumps'); if (r.eaten) { track('eats'); if (r.eaten.t === 'k' && r.eaten.c !== mover) track('kings'); } }
  $('warp').classList.remove('go'); $('warp').offsetWidth; $('warp').classList.add('go'); sound('jump'); buzz([30,40,60]);
  if (r.eaten) toast('🕳 Время съело фигуру!');
  if (G.mode === 'puzzle') return solved();
  newTurn();
}
function solved() {
  G.tm = null; G.sel = null; G.over = {winner:'w', why:'мат'}; token++; render();
  const i = G.pz, first = !P.solved.includes(i);
  if (first) { P.solved.push(i); P.coins += 25; P.xp += 30; track('puzzles'); }
  sound('win'); header();
  const t = token;
  setTimeout(() => t === token && modal(`<h3>🧩 Решено!</h3><p>${first ? '+25 💎 · +30 опыта' : 'Уже решалась'}</p>`, [i + 1 < PUZZLES.length ? ['Следующая', () => puzzle(i + 1)] : ['Отлично', () => go('puzzles')], ['К списку', () => go('puzzles')]]), 700);
}
function failPuzzle() { sound('lose'); buzz(80); toast('Это не мат. Попробуй ещё!'); G.sel = null; G.tm = null; render(); }
function hint() {
  if (G.over || isBot()) return;
  const cost = 10; if (P.coins < cost) return toast('Нужно 10 💎');
  let sq, text;
  if (G.mode === 'puzzle') {
    for (let k = G.hist.length - 1; k >= 0 && sq == null; k--) for (let i = 0; i < 64; i++) { const r = E.jump(G.s, i, G.hist[k], G.used); if (!r || (r.eaten && r.eaten.t === 'k')) continue; const e = E.result(r.state); if (e && e.winner === 'w') { sq = i; text = `Прыгни этой фигурой назад на ${G.hist.length - k} полуход(ов)`; break; } }
  } else {
    const a = E.botAction(G.s, {depth:3, noise:0, jump:200, used:G.used}, G.hist);
    if (a.move) { sq = a.move.from; G.mark = [a.move.from, a.move.to]; text = 'Попробуй этот ход'; }
    else { sq = a.jump.sq; text = `Прыжок этой фигурой назад на ${G.hist.length - a.jump.k} полуход(ов)`; }
  }
  if (sq == null) return;
  P.coins -= cost; save(); header(); G.sel = sq; G.tm = null; render(); toast('💡 ' + text);
}
function finish() {
  if (G.done) return; G.done = true;
  const w = G.over.winner, name = c => c === 'w' ? 'белые' : 'чёрные';
  let title, extra = '', top = '<div style="font-size:60px">🏆</div>';
  if (G.mode === 'two') { title = w ? 'Победили ' + name(w) : 'Ничья'; sound('win'); }
  else {
    const b = BOTS[G.bot], win = w === G.me; top = avatar(b);
    let coins, xp;
    if (win) { P.stats.streak++; P.stats.best = Math.max(P.stats.best, P.stats.streak); const bonus = Math.min(P.stats.streak, 10) * 5; coins = 30 + G.bot * 15 + bonus; xp = 50 + G.bot * 25; if (!P.beaten.includes(G.bot)) P.beaten.push(G.bot); title = '🎉 Победа!'; }
    else if (w) { P.stats.streak = 0; coins = 5; xp = 15; title = 'Поражение'; }
    else { coins = 15; xp = 25; title = 'Ничья'; }
    const before = level(); P.coins += coins; P.xp += xp; track('games'); track(win ? 'wins' : w ? 'losses' : 'draws');
    extra = `<p><b>+${coins} 💎 · +${xp} опыта</b></p><p class="dim">Серия побед: ${P.stats.streak} 🔥</p>` + (level() > before ? `<p>⭐ Новый уровень ${level()}!</p>` : '');
    sound(win ? 'win' : 'lose'); header();
  }
  const again = {mode:G.mode, bot:G.bot, me:G.me, flip:G.flip};
  modal(`${top}<h3>${title}</h3><p class="dim">${G.over.why}</p>${extra}<canvas id="graph" width="320" height="90"></canvas><p class="dim">Кто был впереди (выше — белые)</p>`, [['Ещё раз', () => newGame(again)], ['Посмотреть доску'], ['В меню', () => go('home')]]);
  graph(G.hist.concat([G.s]));
}
function graph(list) {
  const x = $('graph').getContext('2d'); x.strokeStyle = '#ffffff33'; x.beginPath(); x.moveTo(0, 45); x.lineTo(320, 45); x.stroke();
  x.strokeStyle = '#40e0d0'; x.lineWidth = 2; x.beginPath();
  list.forEach((s, i) => { const v = s.b.reduce((n, p) => p ? n + VAL[p.t] * (p.c === 'w' ? 1 : -1) : n, 0); x[i ? 'lineTo' : 'moveTo'](i / Math.max(1, list.length - 1) * 320, 45 - Math.max(-42, Math.min(42, v * 4))); });
  x.stroke();
}
const options = () => { if (G.tm.tab === 'past') return G.hist; const l = (G.tm.tab === 'fut' ? G.fut : G.alt)[G.tm.line]; return l ? l.slice(1) : []; };
function setupSlider(reset) {
  const t = G.tm, n = options().length, sl = $('slider');
  sl.min = 0; sl.max = Math.max(0, n - 1);
  if (reset) t.i = t.tab === 'past' ? Math.max(0, n - 2) : Math.min(1, Math.max(0, n - 1));
  sl.value = t.i;
}
function click(i) {
  if (G.over || isBot() || G.tm) return;
  if (G.sel !== null) {
    const ms = E.moves(G.s).filter(m => m.from === G.sel && m.to === i);
    if (ms.length === 1) return doMove(ms[0]);
    if (ms.length) return modal('<h3>Превращение</h3>', ms.map(m => [{q:'♛ Ферзь',r:'♜ Ладья',b:'♝ Слон',n:'♞ Конь'}[m.promo], () => doMove(m)]));
  }
  const p = G.s.b[i]; G.mark = null; G.sel = p && p.c === G.s.turn && G.sel !== i ? i : null; sound('tap'); render();
}
function playerRow(c, flipped) {
  const bot = G.mode === 'bot' && c !== G.me;
  const count = {}; G.s.b.forEach(p => p && p.c !== c && (count[p.t] = (count[p.t] || 0) + 1));
  let eaten = ''; for (const [t, n] of [['q',1],['r',2],['b',2],['n',2],['p',8]]) for (let i = count[t] || 0; i < n; i++) eaten += pieceSVG(t, E.other(c), P.set);
  const face = bot ? avatar(BOTS[G.bot], 'sm') : `<div class="ico">${c === 'w' ? '⚪' : '⚫'}</div>`;
  const name = bot ? BOTS[G.bot].name : G.mode === 'two' ? (c === 'w' ? 'Белые' : 'Чёрные') : 'Ты';
  return `${face}<div class="t"><b>${name}${G.s.turn === c && !G.over ? ' •' : ''}</b><div class="eaten">${eaten}</div></div>${bot && G.say ? `<div class="say">${G.say}</div>` : ''}`;
}
function render() {
  let shown = G.s, preview = null;
  if (G.tm) {
    const t = G.tm, list = options(), target = list[t.i], n = list.length;
    if (target) { preview = E.jump(G.s, G.sel, target, G.used); shown = preview ? preview.state : target; }
    $('screen').querySelectorAll('[data-tab]').forEach(b => { b.classList.toggle('on', b.dataset.tab === t.tab); b.disabled = (b.dataset.tab !== 'fut' && !G.hist.length) || (G.mode === 'puzzle' && b.dataset.tab !== 'past'); });
    $('screen').querySelectorAll('[data-line]').forEach(b => b.classList.toggle('on', +b.dataset.line === t.line));
    $('lines').style.display = t.tab === 'past' ? 'none' : 'flex';
    let text = !target ? 'Вариация ещё считается…' : t.tab === 'past' ? `Назад на ${n - t.i} полуход(ов) · всё после этого сотрётся` : t.tab === 'fut' ? `Вперёд на ${t.i + 1} из ${n} полуходов` : `Прошлая вариация: полуход ${t.i + 1} из ${n}`;
    if (target && G.used.includes(E.key(target))) text += ' · 🔒 момент уже использован';
    else if (target && !preview) text += ' · сюда прыгнуть нельзя';
    else if (preview && preview.eaten) text += ` · съест ${preview.eaten.c === G.s.turn ? 'свою' : 'чужую'} фигуру!`;
    $('info').textContent = text; $('jump').disabled = !preview;
  }
  const tl = $('timeline'), past = G.hist.length, at = G.tm && G.tm.tab === 'past' ? G.tm.i : -1;
  tl.innerHTML = `<span>Ход ${Math.floor(past / 2) + 1}</span><div class="dots">${G.hist.map((s, i) => `<i class="${i === at ? 'at' : G.used.includes(E.key(s)) ? 'lock' : ''}"></i>`).join('')}<i class="now"></i></div><span>🔒 ${G.used.length / 2}</span>`;
  tl.querySelector('.dots').scrollLeft = 1e6;
  $('tp').style.display = G.tm ? 'block' : 'none';
  if (G.tm && !$('screen').classList.contains('timing')) scrollTo(0, 0);
  $('screen').classList.toggle('timing', !!G.tm);
  $('tm').parentNode.style.display = G.tm ? 'none' : 'flex'; $('status').style.display = G.tm ? 'none' : 'block';
  $('tm').disabled = G.sel === null || !!G.tm || !!G.over;
  $('tm').textContent = G.sel === null ? '⏳ Выбери фигуру для прыжка' : '⏳ Машина времени';
  const base = G.mode === 'two' ? G.flip && G.s.turn === 'b' : G.me === 'b';
  const flipped = base !== !!G.rot;
  $('p1').innerHTML = playerRow(flipped ? 'w' : 'b'); $('p2').innerHTML = playerRow(flipped ? 'b' : 'w');
  const legal = G.sel !== null && !G.tm ? E.moves(G.s).filter(m => m.from === G.sel) : [];
  const bd = $('board'); bd.innerHTML = '';
  for (let n = 0; n < 64; n++) {
    const i = flipped ? 63 - n : n, p = shown.b[i], d = document.createElement('div');
    d.className = 'c ' + (((i >> 3) + (i & 7)) % 2 ? 'd' : 'l');
    if (p) d.innerHTML = pieceSVG(p.t, p.c, P.set);
    if (p && p.t === 'k' && E.inCheck(shown, p.c)) d.classList.add('chk');
    if (i === G.sel) d.classList.add(preview && preview.eaten ? 'eat' : 'sel');
    else if (!G.tm && G.last.includes(i)) d.classList.add('last');
    if (G.mark && G.mark.includes(i)) d.classList.add('hint');
    if (legal.some(m => m.to === i)) { d.classList.add('dot'); if (p) d.classList.add('full'); }
    if (!G.tm && G.anim && G.anim.to === i) { const k = flipped ? -1 : 1; d.classList.add('mv'); d.style.overflow = 'visible'; d.style.zIndex = 2; d.style.setProperty('--dx', ((G.anim.from & 7) - (i & 7)) * 108 * k + '%'); d.style.setProperty('--dy', ((G.anim.from >> 3) - (i >> 3)) * 108 * k + '%'); }
    d.dataset.sq = i; d.onclick = () => click(i); bd.appendChild(d);
  }
  G.anim = null;
  const name = c => c === 'w' ? 'белые' : 'чёрные';
  $('status').textContent = G.mode === 'puzzle' ? `Задача ${G.pz + 1}: мат одним прыжком` : G.over ? (G.over.winner ? `Победили ${name(G.over.winner)}: ${G.over.why}` : `Ничья: ${G.over.why}`) : (isBot() ? 'Соперник думает…' : `Ходят ${name(G.s.turn)}`) + (E.inCheck(G.s, G.s.turn) ? ' · шах!' : '');
}
// системная кнопка «Назад» на Android: true — обработано внутри игры
window.back = () => { if ($('modal').classList.contains('show')) { closeModal(); return true; } if (G) { if (G.tm) { G.tm = null; render(); } else go('home'); return true; } if (tab !== 'home') { go('home'); return true; } return false; };
addEventListener('resize', stars);
stars(); theme(); go('home');

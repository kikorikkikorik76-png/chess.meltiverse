// Движок шахмат + машина времени. Фигура: {t:'pnbrqk', c:'w'|'b', id}
const E = (() => {
  const other = c => c === 'w' ? 'b' : 'w';
  function start() {
    const b = Array(64).fill(null), back = 'rnbqkbnr';
    let id = 1;
    for (let f = 0; f < 8; f++) {
      b[f] = {t: back[f], c: 'b', id: id++}; b[8 + f] = {t: 'p', c: 'b', id: id++};
      b[48 + f] = {t: 'p', c: 'w', id: id++}; b[56 + f] = {t: back[f], c: 'w', id: id++};
    }
    return {b, turn: 'w', castle: 'KQkq', ep: -1};
  }
  const on = (r, f) => r >= 0 && r < 8 && f >= 0 && f < 8;
  const N = [[1,2],[2,1],[-1,2],[-2,1],[1,-2],[2,-1],[-1,-2],[-2,-1]];
  const D = [[1,1],[1,-1],[-1,1],[-1,-1]], O = [[1,0],[-1,0],[0,1],[0,-1]], K = D.concat(O);
  function attacked(b, sq, by) {
    const r = sq >> 3, f = sq & 7;
    const is = (y, x, t) => { if (!on(y, x)) return false; const p = b[y*8+x]; return p && p.c === by && p.t === t; };
    const pr = by === 'w' ? r + 1 : r - 1;
    if (is(pr, f-1, 'p') || is(pr, f+1, 'p')) return true;
    for (const [y, x] of N) if (is(r+y, f+x, 'n')) return true;
    for (const [y, x] of K) if (is(r+y, f+x, 'k')) return true;
    for (const [dirs, t] of [[D, 'b'], [O, 'r']]) for (const [y, x] of dirs) {
      let a = r+y, c = f+x;
      while (on(a, c)) { const p = b[a*8+c]; if (p) { if (p.c === by && (p.t === t || p.t === 'q')) return true; break; } a += y; c += x; }
    }
    return false;
  }
  const king = (b, c) => b.findIndex(p => p && p.t === 'k' && p.c === c);
  function inCheck(s, c) { const k = king(s.b, c); return k >= 0 && attacked(s.b, k, other(c)); }
  function pseudo(s) {
    const out = [], b = s.b, me = s.turn;
    for (let i = 0; i < 64; i++) {
      const p = b[i]; if (!p || p.c !== me) continue;
      const r = i >> 3, f = i & 7;
      if (p.t === 'p') {
        const d = me === 'w' ? -1 : 1, home = me === 'w' ? 6 : 1, last = me === 'w' ? 0 : 7;
        const add = (to, ex) => { if ((to >> 3) === last) for (const q of 'qrbn') out.push({from: i, to, promo: q}); else out.push(Object.assign({from: i, to}, ex)); };
        if (on(r+d, f) && !b[i+8*d]) { add(i+8*d); if (r === home && !b[i+16*d]) add(i+16*d, {dbl: true}); }
        for (const x of [-1, 1]) if (on(r+d, f+x)) {
          const to = i+8*d+x;
          if (b[to] && b[to].c !== me) add(to); else if (to === s.ep && !b[to]) add(to, {ep: true});
        }
      } else if (p.t === 'n' || p.t === 'k') {
        for (const [y, x] of p.t === 'n' ? N : K) if (on(r+y, f+x)) { const to = (r+y)*8+f+x; if (!b[to] || b[to].c !== me) out.push({from: i, to}); }
        const h = me === 'w' ? 60 : 4;
        if (p.t === 'k' && i === h && !attacked(b, h, other(me))) {
          const rook = j => b[j] && b[j].t === 'r' && b[j].c === me;
          if (s.castle.includes(me === 'w' ? 'K' : 'k') && rook(h+3) && !b[h+1] && !b[h+2] && !attacked(b, h+1, other(me))) out.push({from: i, to: h+2, castle: 1});
          if (s.castle.includes(me === 'w' ? 'Q' : 'q') && rook(h-4) && !b[h-1] && !b[h-2] && !b[h-3] && !attacked(b, h-1, other(me))) out.push({from: i, to: h-2, castle: 2});
        }
      } else {
        for (const [y, x] of p.t === 'b' ? D : p.t === 'r' ? O : K) {
          let a = r+y, c = f+x;
          while (on(a, c)) { const to = a*8+c; if (!b[to]) out.push({from: i, to}); else { if (b[to].c !== me) out.push({from: i, to}); break; } a += y; c += x; }
        }
      }
    }
    return out;
  }
  function apply(s, m) {
    const b = s.b.slice(); let p = b[m.from];
    if (m.promo) p = {t: m.promo, c: p.c, id: p.id};
    b[m.to] = p; b[m.from] = null;
    if (m.ep) b[m.to + (p.c === 'w' ? 8 : -8)] = null;
    if (m.castle === 1) { b[m.to-1] = b[m.to+1]; b[m.to+1] = null; }
    if (m.castle === 2) { b[m.to+1] = b[m.to-2]; b[m.to-2] = null; }
    let c = s.castle;
    for (const [sq, fl] of [[60,'KQ'],[4,'kq'],[63,'K'],[56,'Q'],[7,'k'],[0,'q']]) if (m.from === sq || m.to === sq) for (const x of fl) c = c.replace(x, '');
    return {b, turn: other(s.turn), castle: c, ep: m.dbl ? (m.from + m.to) / 2 : -1};
  }
  const moves = s => pseudo(s).filter(m => !inCheck(apply(s, m), s.turn));
  // Прыжок: мир становится как в target, а фигура с клетки sq остаётся на месте и съедает того, кто там стоит.
  // Отпечаток временного момента: расстановка + чей ход
  const key = s => s.b.map(p => p ? p.c + p.t : '.').join('') + s.turn;
  // used: моменты, в которые уже путешествовали. Туда больше попасть нельзя.
  function jump(cur, sq, target, used = []) {
    if (used.includes(key(target))) return null;
    const p = cur.b[sq]; if (!p || p.c !== cur.turn) return null;
    const b = target.b.slice();
    for (let i = 0; i < 64; i++) if (b[i] && b[i].id === p.id) b[i] = null;
    const eaten = b[sq]; b[sq] = p;
    const s = {b, turn: other(cur.turn), castle: target.castle, ep: -1};
    if (king(b, cur.turn) >= 0 && inCheck(s, cur.turn)) return null;
    if (b.every((x, i) => x === cur.b[i] || (x && cur.b[i] && x.id === cur.b[i].id && x.t === cur.b[i].t))) return null; // мир не изменился
    if (used.includes(key(s))) return null;
    return {state: s, eaten, marks: [key(target), key(s)]};
  }
  function result(s) {
    if (king(s.b, 'w') < 0) return {winner: 'b', why: 'белый король съеден во времени'};
    if (king(s.b, 'b') < 0) return {winner: 'w', why: 'чёрный король съеден во времени'};
    // после прыжка может оказаться под шахом тот, кто не ходит: его король берётся следующим ходом
    if (inCheck(s, other(s.turn))) return {winner: s.turn, why: 'король остался под боем'};
    if (!moves(s).length) return inCheck(s, s.turn) ? {winner: other(s.turn), why: 'мат'} : {winner: null, why: 'пат'};
    if (s.b.filter(Boolean).length === 2) return {winner: null, why: 'остались одни короли'};
    return null;
  }
  const V = {p: 100, n: 320, b: 330, r: 500, q: 900, k: 0};
  function evaluate(s) {
    let v = 0;
    for (let i = 0; i < 64; i++) {
      const p = s.b[i]; if (!p) continue;
      const r = i >> 3, f = i & 7, center = 7 - Math.abs(3.5 - r) - Math.abs(3.5 - f);
      let x = V[p.t] + (p.t === 'k' ? -center * 6 : center * (p.t === 'p' ? 3 : 6));
      if (p.t === 'p') x += (p.c === 'w' ? 6 - r : r - 1) * 6;
      v += p.c === s.turn ? x : -x;
    }
    return v;
  }
  function search(s, d, a, beta) {
    if (d <= 0) {
      let best = evaluate(s); if (best >= beta) return best; if (best > a) a = best;
      if (d < -3) return best;
      for (const m of order(s, pseudo(s).filter(m => s.b[m.to]))) {
        const n = apply(s, m); if (inCheck(n, s.turn)) continue;
        const v = -search(n, d-1, -beta, -a); if (v > best) best = v; if (v > a) a = v; if (a >= beta) break;
      }
      return best;
    }
    let best = -1e9, any = false;
    for (const m of order(s, pseudo(s))) {
      const n = apply(s, m); if (inCheck(n, s.turn)) continue; any = true;
      const v = -search(n, d-1, -beta, -a); if (v > best) best = v; if (v > a) a = v; if (a >= beta) break;
    }
    if (!any) return inCheck(s, s.turn) ? -100000 - d : 0;
    return best;
  }
  const order = (s, l) => l.map(m => [s.b[m.to] ? V[s.b[m.to].t] * 10 - V[s.b[m.from].t] + 10000 : 0, m]).sort((x, y) => y[0] - x[0]).map(x => x[1]);
  // history: массив позиций прошлого. Уровни: 0 лёгкий, 1 средний, 2 сложный.
  function botAction(s, level, history) {
    const list = moves(s); if (!list.length) return null;
    const o = typeof level === 'object' ? level : [{depth: 1, noise: 160, jump: null}, {depth: 2, noise: 35, jump: 350}, {depth: 3, noise: 5, jump: 220}][level];
    const depth = o.depth, noise = o.noise;
    let best = null, bv = -1e9;
    for (const m of list) {
      const v = -search(apply(s, m), depth-1, -1e9, 1e9) + Math.random() * noise;
      if (v > bv) { bv = v; best = {move: m}; }
    }
    if (o.jump != null) {
      let jv = -1e9, j = null;
      for (let k = Math.max(0, history.length - 20); k < history.length; k++) for (let i = 0; i < 64; i++) {
        const r = jump(s, i, history[k], o.used || []); if (!r) continue;
        const end = result(r.state);
        const v = end ? (end.winner === s.turn ? 1e6 : end.winner ? -1e6 : 0) : -search(r.state, Math.min(depth - 1, 2), -1e9, 1e9);
        if (v > jv) { jv = v; j = {jump: {sq: i, target: history[k], k}}; }
      }
      if (j && jv > bv + o.jump) return j; // прыгает только ради большой выгоды
    }
    return best;
  }
  // Один полуход вариации: взятия чаще, остальное случайно
  function varStep(s) {
    if (result(s)) return null;
    const l = moves(s); let best = null, bv = -1e9;
    for (const m of l) { const t = s.b[m.to]; const v = (t ? V[t.t] : 0) + Math.random() * 260; if (v > bv) { bv = v; best = m; } }
    return apply(s, best);
  }
  const score = s => search(s, 1, -1e9, 1e9) * (s.turn === 'w' ? 1 : -1);
  // Прошлое после прыжка назад стирается; прошлая вариация заменяет собой настоящее прошлое
  function travelHistory(hist, cur, spec) {
    if (spec.tab === 'past') return hist.slice(0, spec.i);
    if (spec.tab === 'alt') return hist.slice(0, spec.from).concat(spec.line.slice(0, spec.i + 1));
    return hist.concat([cur]);
  }
  return {key, travelHistory, start, moves, apply, jump, result, inCheck, botAction, varStep, other, score};
})();
if (typeof module !== 'undefined') module.exports = E;

const E = require('./app/src/main/assets/engine.js'), assert = require('assert');
function perft(s, d) { return d ? E.moves(s).reduce((n, m) => n + perft(E.apply(s, m), d - 1), 0) : 1; }
const s0 = E.start();
assert.deepStrictEqual([perft(s0,1), perft(s0,2), perft(s0,3), perft(s0,4)], [20, 400, 8902, 197281]);
const mv = (s, a) => { const q = x => (8 - +x[1]) * 8 + x.charCodeAt(0) - 97; const m = E.moves(s).find(m => m.from === q(a.slice(0,2)) && m.to === q(a.slice(2))); assert(m, a); return E.apply(s, m); };
// пешка a4 прыгает в начало партии: остаётся на a4, а её копия на a2 исчезает
let s = mv(mv(s0, 'a2a4'), 'h7h6');
let r = E.jump(s, 32, s0);
assert(r && r.state.b[32].t === 'p' && !r.state.b[48] && r.state.b[15] && r.state.turn === 'b');
assert.strictEqual(r.state.b.filter(Boolean).length, 32);
// съедает того, кто стоит на клетке в другой линии
const t = {...s0, b: s0.b.slice()}; t.b[32] = t.b[1]; t.b[1] = null;
r = E.jump(s, 32, t); assert(r && r.eaten.c === 'b' && r.state.b.filter(Boolean).length === 31);
// использованный момент закрыт; прошлое стирается
const j = E.jump(s, 32, s0); assert.strictEqual(E.jump(s, 32, s0, j.marks), null);
assert.strictEqual(E.travelHistory([1,2,3,4], 5, {tab:'past', i:1}).join(), '1');
assert.strictEqual(E.travelHistory([1,2,3,4], 5, {tab:'fut'}).join(), '1,2,3,4,5');
assert.strictEqual(E.travelHistory([1,2,3,4], 5, {tab:'alt', from:1, line:[2,7,8,9], i:1}).join(), '1,2,7');
// боты играют целые партии, прыжки не ломают состояние
for (let g = 0; g < 4; g++) {
  let p = E.start(); const h = [];
  for (let i = 0; i < 60 && !E.result(p); i++) {
    const a = E.botAction(p, g % 2, h); const n = a.move ? E.apply(p, a.move) : E.jump(p, a.jump.sq, a.jump.target).state;
    const ids = n.b.filter(Boolean).map(x => x.id); assert.strictEqual(new Set(ids).size, ids.length); h.push(p); p = n;
  }
}
let v = E.start(); for (let i = 0; i < 60 && v; i++) v = E.varStep(v);
const PZ = eval(require('fs').readFileSync('app/src/main/assets/puzzles.js','utf8') + ';PUZZLES');
const un = s => ({...s, b: s.b.map(p => p ? {c:p[0], t:p[1], id:+p.slice(2)} : null)});
for (const z of PZ) { const p = un(z.s), h = z.h.map(un); assert(!E.result(p));
  assert(!E.moves(p).some(m => (E.result(E.apply(p, m)) || {}).winner === 'w'));
  assert(h.some(t => p.b.some((_, i) => { const r = E.jump(p, i, t); return r && (E.result(r.state) || {}).why === 'мат'; }))); }
console.log('OK', PZ.length);

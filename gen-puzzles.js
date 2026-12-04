// Генератор задач: позиции, где обычного мата в 1 нет, а прыжок во времени выигрывает сразу
const E = require('./app/src/main/assets/engine.js'); const out = []; const t0 = Date.now(); const seen = new Set();
const pack = s => ({b: s.b.map(p => p ? p.c + p.t + p.id : 0), turn: s.turn, castle: s.castle, ep: s.ep});
while (out.length < 30 && Date.now() - t0 < 200000) {
  let s = E.start(); const h = [];
  for (let i = 0; i < 70 && !E.result(s); i++) {
    if (i > 12 && s.turn === 'w' && !E.inCheck(s, 'b') && !E.moves(s).some(m => { const r = E.result(E.apply(s, m)); return r && r.winner === 'w'; })) {
      const wins = [];
      for (let k = Math.max(0, h.length - 12); k < h.length; k++) for (let q = 0; q < 64; q++) {
        const r = E.jump(s, q, h[k]); if (!r || (r.eaten && r.eaten.t === 'k')) continue;
        const e = E.result(r.state); if (e && e.winner === 'w' && e.why === 'мат') wins.push([q, k]);
      }
      if (wins.length && wins.length <= 4) {
        const [q, k] = wins[0]; const from = Math.max(0, h.length - 12);
        out.push({s: pack(s), h: h.slice(from).map(pack), n: wins.length}); break;
      }
    }
    const a = E.botAction(s, {depth: 1, noise: 220, jump: null}, h); h.push(s); s = E.apply(s, a.move);
  }
}
out.sort((a, b) => b.n - a.n);
require('fs').writeFileSync(__dirname + '/app/src/main/assets/puzzles.js', 'const PUZZLES=' + JSON.stringify(out) + ';\n');
console.log(out.length);

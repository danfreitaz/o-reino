// Distribuição de pontos no modo solo, para calibrar os títulos.
import * as E from '../public/js/engine.js';
import { decide } from '../public/js/bot.js';
const N = +process.argv[2] || 300;
for (const lvl of ['normal', 'mestre']) for (const power of E.POWERS) {
  const pts = [];
  for (let i = 0; i < N; i++) {
    const rnd = E.rng(i * 7 + 3);
    const g = E.newGame({ players: [{ id: 'a', name: 'a' }], seed: i * 31 + 1, powers: [power] });
    while (g.phase !== 'over') { const r = E.applyAction(g, 0, decide(E.viewFor(g, 0), lvl, 'cauteloso', rnd)); if (!r.ok) E.applyAction(g, 0, { type: 'pass' }); }
    pts.push(g.result.pts[0]);
  }
  pts.sort((a, b) => a - b);
  const q = (p) => pts[Math.floor(p * (pts.length - 1))];
  console.log(lvl.padEnd(7), power.padEnd(10), 'p10', q(.1), 'p50', q(.5), 'p90', q(.9), 'max', pts[pts.length - 1]);
}

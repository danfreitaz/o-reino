// Equilíbrio entre poderes: 3 bots do mesmo nível, poderes girando por todas as cadeiras.
// uso: node test/balance.mjs <partidas> <semente-inicial> <nível>
const DIR = process.env.REINO_JS ? 'file:///' + process.env.REINO_JS.replace(/\\/g, '/') + '/' : '../public/js/';
const E = await import(DIR + 'engine.js');
const { decide, pickStyle } = await import(DIR + 'bot.js');
const N = +process.argv[2] || 60, S0 = +process.argv[3] || 1, LV = process.argv[4] || 'mestre';
const PERMS = [[0, 1, 2], [0, 2, 1], [1, 0, 2], [1, 2, 0], [2, 0, 1], [2, 1, 0]];
const out = { n: 0, wins: [0, 0, 0], tie: 0, sum: [0, 0, 0], sq: [0, 0, 0], seatWins: [0, 0, 0], src: {}, invalid: 0 };
for (let k = 0; k < N; k++) {
  const seed = S0 + k, perm = PERMS[k % 6];
  const powers = perm.map((i) => E.POWERS[i]);
  const rand = E.rng(seed * 31 + 7);
  const g = E.newGame({ players: [0, 1, 2].map((i) => ({ id: 'b' + i, name: 'b' + i })), seed, powers });
  const st = [0, 1, 2].map(() => pickStyle(rand));
  let guard = 0;
  while (g.phase !== 'over' && guard++ < 200) {
    const a = decide(E.viewFor(g, g.turn), LV, st[g.turn], rand);
    if (!E.applyAction(g, g.turn, a).ok) { out.invalid++; break; }
  }
  const sc = E.score(g.board, g.rules);
  out.n++;
  sc.totals.forEach((v, i) => { out.sum[i] += v; out.sq[i] += v * v; });
  if (g.result.tie) out.tie++;
  else { const w = g.result.winners[0]; out.wins[E.POWERS.indexOf(g.players[w].power)]++; out.seatWins[w]++; }
  const bt = (id) => (E.CELLS[id].kind === "R" ? "rota" : g.board[id].t);
  for (const p of sc.pairs) { const key = bt(p.a) + "|" + bt(p.b) + (p.via === "rua" ? " (rua)" : ""); out.src[key] = (out.src[key] || [0, 0, 0]).map((x, j) => x + p.pts[j]); }
  for (const c of sc.complexes) { const key = 'complexo ' + c.type; out.src[key] = (out.src[key] || [0, 0, 0]).map((x, i) => x + c.pts[i]); }
}
console.log(JSON.stringify(out));

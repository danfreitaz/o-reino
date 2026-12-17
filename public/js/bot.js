// O Reino — bots. Recebem só a visão filtrada de um jogador (viewFor) e devolvem a mesma ação de um humano.
import { POWERS, PIECES, BAG_LIST, ROTATIONS, isRoad, legalCells as legal, score, simulate, NEIGHBORS, CELLS, PAIR_LIST } from './engine.js';

// Parâmetros de cada nível, num lugar só.
export const LEVELS = {
  ruim: {
    name: 'Ruim', desc: 'Pensa só na jogada da vez e erra com frequência, como quem está aprendendo.',
    harm: 0, noise: 1.6, blunder: 0.22, potential: 0, lookahead: 0, reply: 0, think: [1500, 3200],
  },
  normal: {
    name: 'Normal', desc: 'Conhece as conexões e joga razoável, mas às vezes ajuda os rivais sem notar.',
    harm: 0.25, noise: 0.7, blunder: 0.08, potential: 0.25, lookahead: 0, reply: 0, think: [1100, 2500],
  },
  bom: {
    name: 'Bom', desc: 'Atrapalha os outros poderes, prepara vizinhanças e guarda peças para depois.',
    harm: 0.65, noise: 0.28, blunder: 0.03, potential: 0.45, lookahead: 0, reply: 0, think: [900, 2100],
  },
  mestre: {
    name: 'Mestre', desc: 'Lê a mesa inteira, deduz o poder dos rivais e planeja a próxima peça. Ainda erra, raramente.',
    harm: 1.0, noise: 0.08, blunder: 0.01, potential: 0.35, lookahead: 0.35, reply: 0.6, think: [900, 2000],
  },
};
export const STYLES = {
  agressivo: { harm: 1.3, own: 1, potential: 0.8 },
  cauteloso: { harm: 0.9, own: 1, potential: 1.35 },
  oportunista: { harm: 0.85, own: 1.2, potential: 0.9 },
};

// Peças que ainda podem sair do saco (o que se vê: tabuleiro e a própria mão)
function unseenCounts(view) {
  const c = {};
  BAG_LIST.forEach((t) => (c[t] = (c[t] || 0) + 1));
  Object.values(view.board).forEach((p) => { if (c[p.t]) c[p.t]--; });
  view.players[view.me].hand.forEach((t) => { if (c[t]) c[t]--; });
  return c;
}

// Melhor parceiro esperado para cada tipo, no poder pi
function partnerValue(pi, counts) {
  const v = {};
  for (const { a, b, pts } of PAIR_LIST) {
    const val = pts[pi];
    if (val <= 0) continue;
    if ((counts[b] || 0) > 0 || b === 'rota' || b === 'castelo') v[a] = Math.max(v[a] || 0, val);
    if ((counts[a] || 0) > 0 || a === 'rota' || a === 'castelo') v[b] = Math.max(v[b] || 0, val);
  }
  return v;
}

// Probabilidade de cada poder pertencer a um rival, deduzida das jogadas vistas
export function rivalWeights(view) {
  const myPower = view.players[view.me].power;
  const others = POWERS.filter((p) => p !== myPower);
  const w = [0, 0, 0];
  const rivals = view.players.map((p, i) => i).filter((i) => i !== view.me);
  if (rivals.length >= 2) { others.forEach((p) => (w[POWERS.indexOf(p)] = 1)); return w; }
  if (!rivals.length) return w;
  // Um rival: qual dos dois poderes ele tem? Soma do que suas jogadas renderam a cada poder
  const r = rivals[0];
  const known = view.players[r].power;
  if (known) { w[POWERS.indexOf(known)] = 1; return w; }
  const acc = [0, 0, 0];
  view.log.filter((m) => m.p === r && m.delta).forEach((m) => m.delta.forEach((d, i) => (acc[i] += d)));
  const ex = others.map((p) => Math.exp(0.8 * acc[POWERS.indexOf(p)]));
  const sum = ex.reduce((a, b) => a + b, 0);
  others.forEach((p, k) => (w[POWERS.indexOf(p)] = ex[k] / sum));
  return w;
}

function candidates(view) {
  const hand = [...new Set(view.players[view.me].hand)];
  const g = { board: view.board };
  const out = [];
  for (const t of hand) {
    if (view.phase === 'portoFinal' && t !== 'porto') continue;
    for (const cell of legal(g, t)) {
      for (const rot of isRoad(t) ? ROTATIONS[t] : [0]) out.push({ piece: t, cell, rot });
    }
  }
  return out;
}

// Decide uma jogada. rand: função de sorteio. Retorna ação.
export function decide(view, levelKey = 'normal', styleKey = 'oportunista', rand = Math.random) {
  const L = LEVELS[levelKey] || LEVELS.normal;
  const S = STYLES[styleKey] || STYLES.oportunista;
  const me = view.players[view.me];
  const pi = POWERS.indexOf(me.power);
  const rules = view.rules;
  const base = score(view.board, rules).totals;
  const w = rivalWeights(view);
  const counts = unseenCounts(view);
  const pv = partnerValue(pi, counts);

  const cands = candidates(view);
  if (!cands.length) return { type: 'pass' };

  const evalMove = (m, board, baseT) => {
    const s = simulate(board, m.piece, m.cell, m.rot, rules).totals;
    const d = s.map((v, i) => v - baseT[i]);
    let harm = 0;
    for (let i = 0; i < 3; i++) if (i !== pi) harm += w[i] * d[i];
    let pot = 0;
    if (L.potential) {
      // Vizinhos livres que podem receber um bom parceiro depois
      const free = NEIGHBORS[m.cell].filter((n) => n && !board[n] && CELLS[n].kind === 'T').length;
      pot += (pv[m.piece] || 0) * Math.min(free, 3) * 0.35;
      // Peça sem valor para mim agora: melhor guardar se for útil depois
      if (d[pi] <= 0 && (pv[m.piece] || 0) > 0) pot -= 0.4;
    }
    return { d, harm, pot, s };
  };

  let scored = cands.map((m) => {
    const e = evalMove(m, view.board, base);
    const v = S.own * e.d[pi] - L.harm * S.harm * e.harm + L.potential * S.potential * e.pot;
    return { m, v, e };
  });

  // Mestre: olha a melhor peça seguinte que sobra na mão
  if (L.lookahead) {
    scored.sort((a, b) => b.v - a.v);
    const top = scored.slice(0, 8);
    for (const c of top) {
      const board2 = { ...view.board, [c.m.cell]: isRoad(c.m.piece) ? { t: c.m.piece, rot: c.m.rot } : { t: c.m.piece } };
      const rest = me.hand.slice(); rest.splice(rest.indexOf(c.m.piece), 1);
      let best = 0;
      for (const t of new Set(rest)) {
        const cells = legal({ board: board2 }, t).slice(0, 18);
        for (const cell of cells) for (const rot of isRoad(t) ? ROTATIONS[t] : [0]) {
          const s = simulate(board2, t, cell, rot, rules).totals;
          const gain = s[pi] - c.e.s[pi];
          if (gain > best) best = gain;
        }
      }
      c.v += L.lookahead * best * 0.6;
      // Resposta provável dos rivais: o que uma peça ainda não vista renderia a eles
      let threat = 0, tot = 0;
      for (const [t, n] of Object.entries(counts)) {
        if (n <= 0) continue;
        let bestR = 0;
        const cells = legal({ board: board2 }, t);
        for (const cell of cells) for (const rot of isRoad(t) ? ROTATIONS[t] : [0]) {
          const s = simulate(board2, t, cell, rot, rules).totals;
          let g2 = 0;
          for (let i = 0; i < 3; i++) if (i !== pi) g2 += w[i] * (s[i] - c.e.s[i]);
          g2 -= 0.5 * (s[pi] - c.e.s[pi]);
          if (g2 > bestR) bestR = g2;
        }
        threat += n * bestR; tot += n;
      }
      if (tot) c.v -= L.reply * (threat / tot);
    }
  }

  // Ruído humano e erro plausível
  for (const c of scored) c.v += (rand() - 0.5) * 2 * L.noise;
  scored.sort((a, b) => b.v - a.v);
  if (rand() < L.blunder && scored.length > 3) {
    // Erro plausível: uma jogada razoável, não a melhor (nunca a pior)
    const k = 1 + Math.floor(rand() * Math.min(5, scored.length - 1));
    return { type: 'place', ...scored[k].m };
  }
  // Última chance do porto: só joga se for bom para mim
  if (view.phase === 'portoFinal') {
    const best = scored[0];
    return best.e.d[pi] - L.harm * best.e.harm > 0 ? { type: 'place', ...best.m } : { type: 'pass' };
  }
  return { type: 'place', ...scored[0].m };
}

export function thinkTime(levelKey, view, rand = Math.random) {
  const L = LEVELS[levelKey] || LEVELS.normal;
  const [a, b] = L.think;
  const free = 18 - Object.keys(view.board).length;
  const hard = Math.min(1, free / 14);
  return Math.round(a + (b - a) * (0.35 * rand() + 0.65 * hard * rand()));
}

export const pickStyle = (rand = Math.random) => Object.keys(STYLES)[Math.floor(rand() * 3)];

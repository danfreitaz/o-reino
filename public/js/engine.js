// O Reino — motor de regras. Compartilhado entre o navegador e o servidor (Worker).
// Puro: sem DOM, sem rede. Todo estado é JSON serializável.

export const POWERS = ['militar', 'economico', 'social'];
export const POWER_NAMES = { militar: 'Militar', economico: 'Econômico', social: 'Social' };

// Hexágonos de topo plano, coordenadas axiais (q, r).
// Índice do lado -> vizinho. Ângulos de tela (y para baixo): 30, -30, -90, -150, 150, 90.
export const DIRS = [[1, 0], [1, -1], [0, -1], [-1, 0], [-1, 1], [0, 1]];
export const SIDE_ANGLES = [30, -30, -90, -150, 150, 90];

// Colunas do tabuleiro: q -> [r inicial, tipos de cima para baixo]
// T terreno, M montanha, S mar, R rota, C castelo
const COLUMNS = {
  '-3': [0, 'RMMS'],
  '-2': [-1, 'MTTTS'],
  '-1': [-2, 'MTTTTS'],
  '0': [-3, 'MTTCTTS'],
  '1': [-3, 'MTTTTS'],
  '2': [-3, 'MTTTS'],
  '3': [-3, 'RMMS'],
};

export const CELLS = {};
for (const [qs, [r0, kinds]] of Object.entries(COLUMNS)) {
  const q = +qs;
  [...kinds].forEach((k, i) => { const r = r0 + i; CELLS[`${q},${r}`] = { id: `${q},${r}`, q, r, kind: k }; });
}
export const CELL_IDS = Object.keys(CELLS);
export const TERRAIN_IDS = CELL_IDS.filter((id) => CELLS[id].kind === 'T');
export const SEA_IDS = CELL_IDS.filter((id) => CELLS[id].kind === 'S');

export function neighbor(id, d) {
  const c = CELLS[id];
  const n = `${c.q + DIRS[d][0]},${c.r + DIRS[d][1]}`;
  return CELLS[n] ? n : null;
}
export const NEIGHBORS = Object.fromEntries(CELL_IDS.map((id) => [id, DIRS.map((_, d) => neighbor(id, d))]));

// Bordas marcadas no tabuleiro (as 55 conexões): entre casas que podem receber peças ou já têm uma.
const LINKABLE = new Set(['T', 'C', 'R', 'S']);
export const EDGES = [];
for (const id of CELL_IDS) {
  NEIGHBORS[id].forEach((n, d) => {
    if (!n || id > n) return;
    const a = CELLS[id].kind, b = CELLS[n].kind;
    if (!LINKABLE.has(a) || !LINKABLE.has(b)) return;
    if (a === 'S' && b === 'S') return;
    if ((a === 'S' && b === 'R') || (a === 'R' && b === 'S')) return;
    EDGES.push({ a: id, b: n, d });
  });
}

// Peças
export const PIECES = {
  castelo: { name: 'Castelo', power: 'militar' },
  quartel: { name: 'Quartel', power: 'militar', count: 3 },
  torre: { name: 'Torre', power: 'militar', count: 2 },
  casa: { name: 'Casa', power: 'social', count: 3 },
  praca: { name: 'Praça', power: 'social', count: 1 },
  taverna: { name: 'Taverna', power: 'social', count: 2 },
  igreja: { name: 'Igreja', power: 'social', count: 1 },
  mercado: { name: 'Mercado', power: 'economico', count: 3 },
  fazenda: { name: 'Fazenda', power: 'economico', count: 2 },
  porto: { name: 'Porto', power: 'economico', count: 1 },
  caminho: { name: 'Caminho', power: null, count: 2, road: [0, 3] },
  joelho: { name: 'Joelho', power: null, count: 2, road: [3, 1] },
  cruzamento: { name: 'Cruzamento', power: null, count: 1, road: [0, 2, 4] },
  rota: { name: 'Rota', power: null },
};
export const ROAD_TYPES = ['caminho', 'joelho', 'cruzamento'];
export const isRoad = (t) => ROAD_TYPES.includes(t);
// Rotações distintas de cada rua
export const ROTATIONS = { caminho: [0, 1, 2], joelho: [0, 1, 2, 3, 4, 5], cruzamento: [0, 1] };
export function roadSides(t, rot) {
  if (t === 'praca') return [0, 1, 2, 3, 4, 5];
  return PIECES[t].road.map((s) => (s + rot) % 6);
}

export const BAG_LIST = Object.entries(PIECES).flatMap(([t, p]) => Array(p.count || 0).fill(t));

// Tabela de conexões: [militar, econômico, social]
const P = (m, e, s) => [m, e, s];
const PAIR_TABLE = {
  'fazenda|mercado': P(0, 1, 0), 'fazenda|porto': P(0, 1, 0), 'mercado|porto': P(0, 1, 0),
  'mercado|rota': P(0, 1, 0), 'mercado|praca': P(0, 1, 0), 'porto|torre': P(0, 1, 0),
  'mercado|mercado': P(0, -1, 0), 'porto|taverna': P(0, -1, 0),
  'castelo|torre': P(1, 0, 0), 'castelo|quartel': P(1, 0, 0), 'rota|torre': P(1, 0, 0),
  'casa|torre': P(1, 0, 0), 'porto|quartel': P(1, 0, 0),
  'praca|torre': P(-1, 0, 0), 'taverna|torre': P(-1, 0, 0),
  'casa|praca': P(0, 0, 1), 'casa|igreja': P(0, 0, 1), 'casa|taverna': P(0, 0, 1),
  'praca|taverna': P(0, 0, 1), 'igreja|praca': P(0, 0, 1),
  'igreja|taverna': P(0, 0, -1),
};
export function pairPoints(a, b) {
  const k = a < b ? `${a}|${b}` : `${b}|${a}`;
  return PAIR_TABLE[k] || null;
}
export const PAIR_LIST = Object.entries(PAIR_TABLE).map(([k, pts]) => ({ a: k.split('|')[0], b: k.split('|')[1], pts }));

export const COMPLEXES = {
  feira: { name: 'Feira', need: ['mercado', 'mercado', 'mercado'], pts: P(0, 2, 0) },
  centro: { name: 'Centro', need: ['igreja', 'praca', 'taverna'], pts: P(0, 0, 2) },
  marinha: { name: 'Marinha', need: ['porto', 'quartel', 'torre'], pts: P(2, 0, 0) },
};

// Triângulos de três casas mutuamente vizinhas
export const TRIANGLES = (() => {
  const seen = new Set(); const out = [];
  for (const id of CELL_IDS) for (let d = 0; d < 6; d++) {
    const b = NEIGHBORS[id][d], c = NEIGHBORS[id][(d + 1) % 6];
    if (!b || !c) continue;
    const tri = [id, b, c].sort(); const k = tri.join(' ');
    if (!seen.has(k)) { seen.add(k); out.push(tri); }
  }
  return out;
})();

export const DEFAULT_RULES = { chainRoads: true, handSize: 3 };

// Tipo "construção" de uma casa do tabuleiro (para pontuar), ou null
function buildingAt(board, id) {
  const cell = CELLS[id];
  if (cell.kind === 'R') return 'rota';
  const p = board[id];
  if (!p || isRoad(p.t)) return null;
  return p.t;
}

// Calcula todas as conexões, complexos e totais de um tabuleiro.
export function score(board, rules = DEFAULT_RULES) {
  const pairs = new Map(); // "a b" -> {a, b, via, pts}
  const addPair = (a, b, via) => {
    if (a === b) return;
    const [x, y] = a < b ? [a, b] : [b, a];
    const k = `${x} ${y}`;
    if (pairs.has(k)) return;
    const pts = pairPoints(buildingAt(board, x), buildingAt(board, y));
    pairs.set(k, { a: x, b: y, via, pts: pts ? pts.slice() : [0, 0, 0] });
  };
  // Vizinhança direta
  for (const id of CELL_IDS) {
    if (!buildingAt(board, id)) continue;
    for (const n of NEIGHBORS[id]) if (n && n > id && buildingAt(board, n)) addPair(id, n, 'adj');
  }
  // Redes de ruas (e praça)
  const hubs = CELL_IDS.filter((id) => board[id] && (isRoad(board[id].t) || board[id].t === 'praca'));
  if (hubs.length) {
    const parent = Object.fromEntries(hubs.map((h) => [h, h]));
    const find = (x) => (parent[x] === x ? x : (parent[x] = find(parent[x])));
    const attach = new Map();
    const add = (h, b) => { const r = h; if (!attach.has(r)) attach.set(r, []); attach.get(r).push(b); };
    for (const h of hubs) {
      const p = board[h];
      if (p.t === 'praca') add(h, h);
      for (const d of roadSides(p.t, p.rot || 0)) {
        const n = NEIGHBORS[h][d];
        if (!n) continue;
        const q = board[n];
        if (q && (isRoad(q.t) || q.t === 'praca')) {
          if (rules.chainRoads && roadSides(q.t, q.rot || 0).includes((d + 3) % 6)) parent[find(n)] = find(h);
          else if (q.t === 'praca') add(h, n);
        } else if (buildingAt(board, n)) add(h, n);
      }
    }
    const groups = new Map();
    for (const [h, bs] of attach) {
      const r = find(h);
      if (!groups.has(r)) groups.set(r, new Set());
      bs.forEach((b) => groups.get(r).add(b));
    }
    for (const set of groups.values()) {
      const arr = [...set];
      for (let i = 0; i < arr.length; i++) for (let j = i + 1; j < arr.length; j++) addPair(arr[i], arr[j], 'rua');
    }
  }
  // Complexos (só por vizinhança direta)
  const complexes = [];
  for (const tri of TRIANGLES) {
    const types = tri.map((id) => buildingAt(board, id));
    if (types.includes(null)) continue;
    const key = types.slice().sort().join(',');
    for (const [name, cx] of Object.entries(COMPLEXES)) {
      if (cx.need.join(',') !== key) continue;
      complexes.push({ type: name, cells: tri, pts: cx.pts.slice() });
      if (name === 'feira') {
        // Na feira vale só o complexo: some a concorrência entre os três mercados
        for (let i = 0; i < 3; i++) for (let j = i + 1; j < 3; j++) {
          const [x, y] = tri[i] < tri[j] ? [tri[i], tri[j]] : [tri[j], tri[i]];
          const pr = pairs.get(`${x} ${y}`);
          if (pr) { pr.pts = [0, 0, 0]; pr.feira = true; }
        }
      }
    }
  }
  const totals = [0, 0, 0];
  const list = [...pairs.values()];
  for (const p of list) for (let i = 0; i < 3; i++) totals[i] += p.pts[i];
  for (const c of complexes) for (let i = 0; i < 3; i++) totals[i] += c.pts[i];
  return { pairs: list, complexes, totals };
}

// ---------- Sorteio com semente ----------
export function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
export function shuffle(arr, rand) {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rand() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}

// ---------- Partida ----------
// players: [{id, name, bot?}]; powers: lista opcional de poderes já definidos (solo).
// Um poder null significa que o jogador governa pelos três (Reino do Dia).
// opening: terrenos que já começam ocupados pelas primeiras peças do saco. O porto não entra na saída: fica na fila.
export function newGame({ players, seed, rules = {}, powers, opening = [] }) {
  const rand = rng(seed);
  const R = { ...DEFAULT_RULES, ...rules };
  const pw = powers || shuffle(POWERS, rand).slice(0, players.length);
  const bag = shuffle(BAG_LIST, rand);
  const board = { '0,0': { t: 'castelo' } };
  for (const cell of opening) {
    const [t] = bag.splice(bag.findIndex((x) => x !== 'porto'), 1);
    board[cell] = isRoad(t) ? { t, rot: 0 } : { t };
  }
  const ps = players.map((p, i) => ({ ...p, power: pw[i], hand: bag.splice(0, R.handSize) }));
  return {
    rules: R, players: ps, bag, board,
    turn: 0, phase: 'play', log: [], moveNo: 0, last: null, result: null,
  };
}

export const terrainFull = (g) => TERRAIN_IDS.every((id) => g.board[id]);

export function legalCells(g, t) {
  if (t === 'porto') return SEA_IDS.filter((id) => !g.board[id]);
  return TERRAIN_IDS.filter((id) => !g.board[id]);
}

export function hasMove(g, pi) {
  const h = g.players[pi].hand;
  return h.some((t) => legalCells(g, t).length > 0);
}

// Valida e aplica uma ação. Retorna {ok, error}
export function applyAction(g, pi, action) {
  if (g.phase === 'over') return { ok: false, error: 'A partida já terminou.' };
  if (pi !== g.turn) return { ok: false, error: 'Não é a sua vez.' };
  const pl = g.players[pi];
  if (action.type === 'pass') {
    if (g.phase !== 'portoFinal') return { ok: false, error: 'Só é possível passar na última chance do porto.' };
    g.log.push({ n: ++g.moveNo, p: pi, pass: true });
    g.last = { p: pi, pass: true, n: g.moveNo };
    finish(g);
    return { ok: true };
  }
  if (action.type !== 'place') return { ok: false, error: 'Ação desconhecida.' };
  const { piece, cell } = action;
  const rot = Number.isInteger(action.rot) ? ((action.rot % 6) + 6) % 6 : 0;
  if (!pl.hand.includes(piece)) return { ok: false, error: 'Essa peça não está na sua mão.' };
  if (g.phase === 'portoFinal' && piece !== 'porto') return { ok: false, error: 'Agora só o porto pode ser jogado.' };
  if (!CELLS[cell]) return { ok: false, error: 'Casa inexistente.' };
  if (!legalCells(g, piece).includes(cell)) {
    return { ok: false, error: piece === 'porto' ? 'O porto só pode ser construído no mar.' : 'Escolha um terreno livre.' };
  }
  const before = score(g.board, g.rules).totals;
  pl.hand.splice(pl.hand.indexOf(piece), 1);
  g.board[cell] = isRoad(piece) ? { t: piece, rot } : { t: piece };
  const after = score(g.board, g.rules).totals;
  const delta = after.map((v, i) => v - before[i]);
  let drew = false;
  if (g.bag.length && g.phase === 'play') { pl.hand.push(g.bag.shift()); drew = true; }
  g.moveNo++;
  g.last = { p: pi, piece, cell, rot, delta, n: g.moveNo };
  g.log.push({ n: g.moveNo, p: pi, piece, cell, rot, delta });
  if (g.phase === 'portoFinal') { finish(g); return { ok: true, drew }; }
  if (terrainFull(g)) {
    const next = (pi + 1) % g.players.length;
    const portoPlaced = SEA_IDS.some((id) => g.board[id]);
    if (!portoPlaced && g.players[next].hand.includes('porto')) { g.phase = 'portoFinal'; g.turn = next; }
    else finish(g);
    return { ok: true, drew };
  }
  advance(g);
  return { ok: true, drew };
}

function advance(g) {
  const n = g.players.length;
  for (let k = 1; k <= n; k++) {
    const i = (g.turn + k) % n;
    if (hasMove(g, i)) { g.turn = i; return; }
  }
  finish(g);
}

export function finish(g) {
  g.phase = 'over';
  const s = score(g.board, g.rules);
  const pts = g.players.map((p) => (p.power ? s.totals[POWERS.indexOf(p.power)] : dayTotal(s.totals)));
  const best = Math.max(...pts);
  const winners = g.players.map((_, i) => i).filter((i) => pts[i] === best);
  g.result = { totals: s.totals, pts, winners, tie: winners.length > 1 && g.players.length > 1 };
}

// Visão filtrada: só o que esse jogador enxerga na mesa
export function viewFor(g, pi, { openObjectives = false } = {}) {
  const over = g.phase === 'over';
  return {
    rules: g.rules,
    me: pi,
    board: g.board,
    turn: g.turn,
    phase: g.phase,
    moveNo: g.moveNo,
    last: g.last,
    log: g.log,
    bagCount: g.bag.length,
    result: g.result,
    players: g.players.map((p, i) => ({
      id: p.id, name: p.name, bot: p.bot || null,
      handCount: p.hand.length,
      hand: i === pi ? p.hand.slice() : null,
      power: i === pi || over || openObjectives ? p.power : null,
    })),
  };
}

// Simula a colocação numa cópia (para prévia e bots)
export function simulate(board, piece, cell, rot, rules) {
  const b = { ...board, [cell]: isRoad(piece) ? { t: piece, rot } : { t: piece } };
  return score(b, rules);
}

// Feitos da partida, a partir do registro de jogadas (cada jogada guarda a variação de pontos dos três poderes).
// obras: o que o jogador somou para o próprio poder com peças do próprio poder.
// golpes: o que tirou dos rivais usando peças de outros poderes. golpesTotal: tudo o que tirou dos rivais.
// favores: o que deu aos rivais sem querer. melhor: a jogada de maior saldo (ganho próprio + dano aos rivais).
export function matchStats(log, players) {
  const pw = players.map((p) => POWERS.indexOf(p.power));
  const st = players.map(() => ({ obras: 0, alheias: 0, golpes: 0, golpesTotal: 0, favores: 0, jogadas: 0, melhor: null }));
  for (const m of log) {
    if (m.pass || !m.delta || !st[m.p]) continue;
    const me = pw[m.p], s = st[m.p], pp = PIECES[m.piece]?.power ?? null;
    const own = m.delta[me];
    let harm = 0, help = 0;
    pw.forEach((r, i) => { if (i === m.p || r === me) return; harm += Math.max(0, -m.delta[r]); help += Math.max(0, m.delta[r]); });
    s.jogadas++;
    if (pp && POWERS.indexOf(pp) === me) s.obras += own; else s.alheias += own;
    if (pp && POWERS.indexOf(pp) !== me) s.golpes += harm;
    s.golpesTotal += harm; s.favores += help;
    const val = own + harm;
    if (val > 0 && (!s.melhor || val > s.melhor.val)) s.melhor = { val, own, harm, piece: m.piece, n: m.n };
  }
  return st;
}

// Colocações com empate (1, 1, 3...)
export function placings(pts) {
  return pts.map((v) => 1 + pts.filter((w) => w > v).length);
}

// ---------- Reino do Dia ----------
// A data gera a ordem das 23 peças. Mudar rng, shuffle ou BAG_LIST muda todos os dias: se for preciso, suba DAY_VERSION.
export const DAY_VERSION = 1;
export const OPENING_CELLS = ['-1,-1', '1,1', '-1,2'];
export const DAY_RANKS = [[-Infinity, 'Escudeiro'], [20, 'Cavaleiro'], [24, 'Barão'], [28, 'Conde'], [31, 'Duque'], [34, 'Rei']];

// 'AAAA-MM-DD' no fuso do reino, e não no do aparelho
export function dayKey(date = new Date()) {
  const p = Object.fromEntries(new Intl.DateTimeFormat('en-US', { timeZone: 'America/Bahia', year: 'numeric', month: '2-digit', day: '2-digit' })
    .formatToParts(date).map((x) => [x.type, x.value]));
  return `${p.year}-${p.month}-${p.day}`;
}
export function daySeed(key) {
  let h = 0x811c9dc5;
  for (const c of `reino-do-dia/${DAY_VERSION}/${key}`) h = Math.imul(h ^ c.charCodeAt(0), 0x01000193);
  return h >>> 0;
}
export function newDayGame(key) {
  return newGame({ players: [{ id: 'dia', name: 'Rei' }], seed: daySeed(key), powers: [null], opening: OPENING_CELLS });
}
// O poder mais fraco conta três vezes: uma na soma e duas no bônus
export const dayTotal = (totals) => totals.reduce((a, b) => a + b, 0) + 2 * Math.min(...totals);
export const dayRank = (total) => DAY_RANKS.filter(([n]) => total >= n).pop()[1];

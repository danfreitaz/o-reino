// O Reino — Como Jogar visual. Usa o próprio tabuleiro, peças e regras do jogo (nada aqui toca partidas reais).
let ctx, root, timers = [], keyHandler = null;
const $ = (s, r = root) => r.querySelector(s);
const clearTimers = () => { timers.forEach((t) => clearTimeout(t)); timers = []; };
const later = (fn, ms) => timers.push(setTimeout(fn, ms));

const SECTIONS = [
  ['trinta', 'Em 30 segundos'], ['tabuleiro', 'O tabuleiro'], ['conexoes', 'Conexões'], ['ruas', 'Ruas e praça'],
  ['complexos', 'Complexos'], ['fim', 'Fim e pontuação'], ['controles', 'Controles'], ['salas', 'Salões e bots'], ['dicas', 'Dicas'],
];

export function open(c) {
  ctx = c;
  root = document.querySelector('#howto');
  root.innerHTML = `<div class="book parch">
    <nav>${'<h2>Como se joga</h2>'}${SECTIONS.map(([k, n], i) => `<button data-sec="${k}"><span class="n">${['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX'][i]}</span>${n}</button>`).join('')}
      <button class="btn close" id="h-close">Fechar o livro</button></nav>
    <div class="page" id="h-page"></div></div>`;
  root.hidden = false;
  ctx.AU.sfx('unroll');
  root.querySelector('nav').addEventListener('click', (e) => {
    const b = e.target.closest('[data-sec]'); if (b) { ctx.AU.sfx('paper'); go(b.dataset.sec); }
  });
  $('#h-close').addEventListener('click', close);
  root.addEventListener('pointerdown', (e) => { if (e.target === root) close(); });
  keyHandler = (e) => {
    if (e.key === 'Escape') { close(); return; }
    const k = root.querySelector(`kbd[data-k="${e.key.toLowerCase()}"]`);
    if (k) { k.classList.remove('press'); void k.offsetWidth; k.classList.add('press'); ctx.AU.sfx('click'); }
  };
  addEventListener('keydown', keyHandler);
  go('trinta');
}
function close() {
  clearTimers(); removeEventListener('keydown', keyHandler);
  root.hidden = true; root.innerHTML = ''; ctx.AU.sfx('paper');
}
function go(k) {
  clearTimers();
  root.querySelectorAll('nav [data-sec]').forEach((b) => b.classList.toggle('on', b.dataset.sec === k));
  const page = $('#h-page');
  page.innerHTML = PAGES[k]();
  page.animate?.([{ opacity: 0, transform: 'translateX(14px)' }, { opacity: 1, transform: 'none' }], { duration: 280, easing: 'ease-out' });
  INIT[k]?.(page);
}

// mini tabuleiro com o componente real
function miniBoard(host, S = 40) {
  host.innerHTML = ctx.ART.mapSVG(S, { decor: false, id: 'm' + Math.random().toString(36).slice(2, 7) });
  return ctx.makeBoardView(host.querySelector('svg'), S);
}
const tile = (t, rot = 0, s = 70) => ctx.ART.tileIcon(t, rot, s);
const pw = (p, s = 22) => ctx.SC.POW_ICON(p, s).replaceAll('#f6ead0', ctx.ART.POWER_COLORS[p]);
const chip = (p, v) => `<span class="chip ${p}${v < 0 ? ' neg' : ''}">${v > 0 ? '+' : '−'}</span>`;

const PAGES = {
  trinta: () => `<h3>O reino em trinta segundos</h3><p class="sub">Três poderes disputam as mesmas terras. Você luta por um deles — em segredo.</p>
    <div class="scenes">
      <div class="scene"><div class="frame" id="sc1"></div><p><span class="n">I</span>Na tua vez, assente uma peça da mão num terreno livre e compre outra do saco.</p></div>
      <div class="scene"><div class="frame" id="sc2"></div><p><span class="n">II</span>Cada vizinhança é uma <b>conexão</b>: ela soma ou tira um ponto de um poder.</p></div>
      <div class="scene"><div class="frame row" id="sc3"></div><p><span class="n">III</span>Quando os 18 terrenos se enchem, os selos se quebram. Vence o poder mais forte.</p></div>
    </div>
    <div class="row" style="justify-content:center;gap:40px;margin-top:30px">${['militar', 'economico', 'social'].map((p) => `<span class="row" style="font-size:22px;font-family:var(--f-cap);font-weight:700">${pw(p, 34)} ${ctx.E.POWER_NAMES[p]}</span>`).join('')}</div>
    <p style="text-align:center;margin-top:18px">Sozinho, você escolhe um poder e busca o recorde. Com 2 ou 3 jogadores, cada um tira um selo secreto.</p>`,
  tabuleiro: () => `<h3>O tabuleiro</h3><p class="sub">Trinta e sete hexágonos. Só os terrenos e o mar recebem peças.</p>
    <div class="two"><div class="demo-board" id="tb"></div>
    <div><table class="pairs"><tr><th>Casa</th><th>Qtd.</th><th>O que aceita</th></tr>
      <tr><td><b>Terreno</b></td><td>18</td><td>Qualquer construção ou rua, menos o porto.</td></tr>
      <tr><td><b>Mar</b></td><td>7</td><td>Só o porto.</td></tr>
      <tr><td><b>Montanha</b></td><td>9</td><td>Nada. Também não conecta.</td></tr>
      <tr><td><b>Rota</b></td><td>2</td><td>Nada, mas conecta: mercados exportam e torres bloqueiam.</td></tr>
      <tr><td><b>Castelo</b></td><td>1</td><td>Já nasce no centro. Fortalece torres e quartéis vizinhos.</td></tr></table>
    <p style="margin-top:18px">As bolinhas nas bordas marcam as <b>55 conexões</b> possíveis. Passe o mouse no mapa ao lado para ver cada tipo de casa.</p>
    <p id="tb-say" class="tryit">Aponte para uma casa do mapa.</p></div></div>`,
  conexoes: () => `<h3>Conexões</h3><p class="sub">Toque numa construção para ver com quem ela se dá bem — ou mal.</p>
    <div class="pair-grid" id="pg">${['quartel', 'torre', 'casa', 'praca', 'taverna', 'igreja', 'mercado', 'fazenda', 'porto', 'castelo'].map((t) => `<button data-t="${t}">${tile(t, 0, 56)}${ctx.E.PIECES[t].name}</button>`).join('')}</div>
    <div style="height:520px;overflow:auto"><table class="pairs" id="pt"><tr><th>Conexão</th><th>Efeito</th><th>Por quê</th></tr>${ctx.E.PAIR_LIST.map((p) => {
      const i = p.pts.findIndex((v) => v); const P = ctx.E.POWERS[i];
      return `<tr data-a="${p.a}" data-b="${p.b}"><td>${ctx.E.PIECES[p.a].name} + ${ctx.E.PIECES[p.b].name}</td><td>${chip(P, p.pts[i])} ${p.pts[i] > 0 ? '+1' : '−1'} ${ctx.E.POWER_NAMES[P]}</td><td><i>${WHY[[p.a, p.b].join('|')] || ''}</i></td></tr>`;
    }).join('')}</table></div>`,
  ruas: () => `<h3>Ruas e praça</h3><p class="sub">Ruas ligam construções distantes. A praça liga todas as vizinhas entre si.</p>
    <div class="two"><div class="demo-board" id="rb"></div>
    <div><p>Cada rua tem pontas: o <b>caminho</b> e o <b>joelho</b> têm duas, o <b>cruzamento</b> três. As construções que tocam essas pontas ficam conectadas, como se fossem vizinhas. Ruas que se encontram formam uma estrada só.</p>
      <p>Gire a rua antes de assentar: <kbd>Q</kbd> <kbd>E</kbd>, a roda do mouse ou o botão direito.</p>
      <div class="mini-hand" id="rh"></div>
      <div class="row"><button class="btn small" id="rl">Girar ⟲</button><button class="btn small" id="rr">Girar ⟳</button><button class="btn small ghost" id="rx">Recomeçar</button></div>
      <p class="tryit" id="rsay"><b>Tente você:</b> ligue a <b>Casa</b> ao <b>Mercado</b> com o caminho. Casa + Mercado vale +1 Econômico.</p></div></div>`,
  complexos: () => `<h3>Complexos</h3><p class="sub">Três construções que se tocam entre si formam um complexo e ganham +2.</p>
    <div class="two"><div class="demo-board" id="cb"></div>
    <div><table class="pairs"><tr><th>Complexo</th><th>Peças unidas</th><th>Bônus</th></tr>
      <tr><td><b>Feira</b></td><td>3 mercados</td><td>${chip('economico', 1)} +2 (some a concorrência entre eles)</td></tr>
      <tr><td><b>Centro</b></td><td>Praça, igreja e taverna</td><td>${chip('social', 1)} +2</td></tr>
      <tr><td><b>Marinha</b></td><td>Torre, quartel e porto</td><td>${chip('militar', 1)} +2</td></tr></table>
      <p>As conexões entre as três peças continuam valendo. Só a vizinhança direta forma complexo — ruas não contam.</p>
      <div class="mini-hand" id="ch"></div>
      <p class="tryit" id="csay"><b>Tente você:</b> a praça e a taverna já estão juntas. Coloque a <b>Igreja</b> tocando as duas para formar o Centro.</p>
      <button class="btn small ghost" id="cx">Recomeçar</button></div></div>`,
  fim: () => `<h3>Fim e pontuação</h3><p class="sub">O reino termina quando os 18 terrenos estão ocupados.</p>
    <div class="two"><div>
      <p>Se o porto ainda não foi construído e o <b>próximo jogador</b> o tiver na mão, ele pode construí-lo no mar como última peça — ou encerrar sem ele.</p>
      <p>Então todas as conexões são contadas, uma a uma, e cada poder soma seus pontos. Os selos se quebram e vence quem representa o poder mais forte. <b>Empates são possíveis</b>: o trono fica dividido.</p>
      <p>Com dois jogadores, um dos poderes fica sem dono — mas seus pontos ainda aparecem no mapa.</p>
      <p>Quando o saco esvazia, joga-se sem comprar.</p></div>
      <div><h4 style="font-size:24px;margin-bottom:10px">Títulos do jogo solo</h4>
      <table class="pairs"><tr><th>Pontos</th><th>Título</th></tr>${[[0, 'Escudeiro'], [4, 'Cavaleiro'], [7, 'Barão'], [10, 'Conde'], [13, 'Duque'], [16, 'Rei']].map(([n, t]) => `<tr><td>${n}+</td><td>${t}</td></tr>`).join('')}</table>
      <div class="scene" style="margin-top:20px"><div class="frame row" id="seals" style="height:180px"></div></div></div></div>`,
  controles: () => `<h3>Controles</h3><p class="sub">Mouse ou teclado. Aperte as teclas e veja-as responder.</p>
    <div class="keys-grid">
      <div class="key"><kbd>Clique</kbd> Escolher a peça na mão e depois o terreno</div>
      <div class="key"><kbd>Arrastar</kbd> Levar a peça da mão direto ao mapa</div>
      <div class="key"><kbd data-k="1">1</kbd><kbd data-k="2">2</kbd><kbd data-k="3">3</kbd><kbd data-k="4">4</kbd> Escolher a peça da mão</div>
      <div class="key"><kbd data-k="q">Q</kbd><kbd data-k="e">E</kbd> Girar a rua escolhida</div>
      <div class="key"><kbd>Roda</kbd> ou <kbd>Botão direito</kbd> Girar a rua sobre o mapa</div>
      <div class="key"><kbd data-k="escape">Esc</kbd> Soltar a peça (ou fechar este livro)</div>
      <div class="key"><kbd data-k="?">?</kbd> Abrir este livro durante a partida</div>
      <div class="key"><kbd>Conexões</kbd> Mostra ou esconde as marcas do mapa</div></div>
    <p class="tryit" style="margin-top:30px">Antes de assentar, a <b>prévia</b> mostra quanto cada poder ganha ou perde naquele terreno, e as conexões novas aparecem tracejadas.</p>
    <p>Durante a partida online, abrir este livro não pausa o jogo: a ampulheta continua correndo.</p>`,
  salas: () => `<h3>Salões e bots</h3><p class="sub">Convoque um conselho, chame amigos pelo código de quatro números ou sente bots nas cadeiras vazias.</p>
    <div class="two"><div><h4 style="font-size:24px;margin-bottom:8px">Os quatro níveis de bot</h4>
      <table class="pairs">${Object.values(ctx.LEVELS).map((L) => `<tr><td><b>${L.name}</b></td><td>${L.desc}</td></tr>`).join('')}</table>
      <p>Os bots enxergam só o que um jogador enxerga: o mapa, a própria mão e as jogadas já feitas. Nunca a mão nem o selo dos outros.</p>
      <p>Se alguém cair, o conselheiro real joga por essa pessoa até ela voltar.</p></div>
      <div><h4 style="font-size:24px;margin-bottom:8px">Leis da mesa</h4>
      <table class="pairs">${ctx.SETTINGS.map((s) => `<tr><td><b>${s.label}</b></td><td>${s.help}</td></tr>`).join('')}</table></div></div>`,
  dicas: () => `<h3>Dicas do velho conselheiro</h3><p class="sub">Poucas, mas valiosas.</p>
    <ul class="tips">
      <li>Os outros veem o mapa tanto quanto você. Ajudar dois poderes ao mesmo tempo esconde qual é o teu.</li>
      <li>Uma peça que só prejudica os rivais pode valer mais do que um ponto para você.</li>
      <li>A praça liga até seis vizinhas: um mercado ao lado dela pode render vários pontos de uma vez.</li>
      <li>Rotas são valiosas para mercados e torres. Elas ficam nos cantos de cima do mapa.</li>
      <li>Guardar o porto pode dar a última palavra do reino — se for o próximo a jogar quando os terrenos acabarem.</li>
      <li>Tavernas atrapalham militares, igrejas e marujos. Coloque-as onde mais doer aos rivais.</li></ul>`,
};
const WHY = {
  'fazenda|mercado': 'Fazendas abastecem o mercado.', 'fazenda|porto': 'Fazendas abastecem o porto.', 'mercado|porto': 'O mercado exporta pelo porto.',
  'mercado|rota': 'O mercado exporta pelas rotas.', 'casa|mercado': 'A casa serve ao mercado.', 'mercado|praca': 'A praça lota o mercado.',
  'porto|torre': 'A torre vira farol do comércio.', 'mercado|mercado': 'A concorrência prejudica.', 'porto|taverna': 'Marujos esquecem de trabalhar.',
  'castelo|torre': 'Defesa do castelo.', 'castelo|quartel': 'Defesa do castelo.', 'rota|torre': 'A torre bloqueia a rota.', 'casa|torre': 'A torre vigia o lar.',
  'porto|quartel': 'O quartel usa o porto para atacar.', 'praca|torre': 'Tanta gente confunde a torre.', 'taverna|torre': 'A guarda esquece o serviço.',
  'quartel|taverna': 'Soldados esquecem de treinar.', 'casa|praca': 'Comunidade cheia.', 'casa|igreja': 'Fiéis por perto.', 'casa|taverna': 'Vizinhos se encontram.',
  'praca|taverna': 'Festa na praça.', 'igreja|praca': 'Procissões na praça.', 'igreja|taverna': 'Religiosos odeiam a taverna.',
};

const INIT = {
  trinta(page) {
    const b1 = miniBoard(page.querySelector('#sc1'), 34), b2 = miniBoard(page.querySelector('#sc2'), 34);
    const f3 = page.querySelector('#sc3');
    const base = { '0,0': { t: 'castelo' } };
    const loop1 = () => { b1.render(base, { animate: false }); later(() => b1.render({ ...base, '0,-1': { t: 'quartel' } }, { animate: true, quiet: true }), 900); later(loop1, 3600); };
    const loop2 = () => {
      const s = { ...base, '-1,0': { t: 'casa' } };
      b2.render(s, { animate: false });
      later(() => b2.render({ ...s, '-1,1': { t: 'praca' } }, { animate: true, quiet: true }), 900);
      later(() => b2.render({ ...s, '-1,1': { t: 'praca' }, '0,1': { t: 'mercado' } }, { animate: true, quiet: true }), 2000);
      later(loop2, 4400);
    };
    const loop3 = () => {
      f3.innerHTML = ['militar', 'economico', 'social'].map((p, i) => `<span style="--dl:${0.4 + i * 0.45}s;display:inline-block" class="res-p">${ctx.SC.sealSVG(p, { cracked: true, size: 100 })}</span>`).join('');
      later(loop3, 4200);
    };
    loop1(); loop2(); loop3();
  },
  tabuleiro(page) {
    const b = miniBoard(page.querySelector('#tb'), 40);
    b.render({ '0,0': { t: 'castelo' } }, { animate: false });
    const say = page.querySelector('#tb-say');
    const names = { T: 'Terreno: recebe uma construção ou rua.', M: 'Montanha: nada se constrói aqui.', S: 'Mar: só o porto.', R: 'Rota: liga mercados e torres para fora do reino.', C: 'Castelo: o coração militar do reino.' };
    b.svg.addEventListener('pointermove', (e) => { const id = e.target.closest('.hit')?.dataset.cell; if (id) say.textContent = names[ctx.E.CELLS[id].kind]; });
  },
  conexoes(page) {
    page.querySelector('#pg').addEventListener('click', (e) => {
      const b = e.target.closest('[data-t]'); if (!b) return;
      ctx.AU.sfx('select');
      page.querySelectorAll('#pg button').forEach((x) => x.classList.toggle('on', x === b));
      const t = b.dataset.t;
      let first = null;
      page.querySelectorAll('#pt tr[data-a]').forEach((r) => { const hit = r.dataset.a === t || r.dataset.b === t; r.classList.toggle('hl', hit); if (hit && !first) first = r; });
      first?.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    });
  },
  ruas(page) { tryIt(page, 'r'); },
  complexos(page) { tryIt(page, 'c'); },
  fim(page) {
    const f = page.querySelector('#seals');
    const loop = () => { f.innerHTML = ['social', 'militar'].map((p, i) => `<span style="--dl:${0.5 + i * 0.5}s;display:inline-block" class="res-p">${ctx.SC.sealSVG(p, { cracked: true, size: 120 })}</span>`).join(''); later(loop, 4000); };
    loop();
  },
};

// "Tente você": peças reais, regras reais, num tabuleiro de treino
function tryIt(page, k) {
  const cfg = k === 'r'
    ? { host: '#rb', hand: ['caminho'], board: { '0,0': { t: 'castelo' }, '-1,-1': { t: 'casa' }, '-1,1': { t: 'mercado' } }, goal: (sc) => sc.pairs.some((p) => p.via === 'rua' && new Set([p.a, p.b]).has('-1,-1') && new Set([p.a, p.b]).has('-1,1')), say: '#rsay', ok: 'A rua liga a Casa ao Mercado: +1 Econômico, mesmo sem serem vizinhos.' }
    : { host: '#cb', hand: ['igreja', 'quartel'], board: { '0,0': { t: 'castelo' }, '1,0': { t: 'praca' }, '1,1': { t: 'taverna' } }, goal: (sc) => sc.complexes.some((c) => c.type === 'centro'), say: '#csay', ok: 'O Centro está formado: +2 Social, além das conexões de cada peça.' };
  const b = miniBoard(page.querySelector(cfg.host), 40);
  let board, hand, sel = 0, rot = 0, done = false;
  const reset = () => { board = { ...cfg.board }; hand = cfg.hand.slice(); sel = 0; rot = 0; done = false; b.reset(); b.render(board, { animate: false }); paint(); page.querySelector(cfg.say).classList.remove('ok'); };
  const paint = () => {
    page.querySelector(k === 'r' ? '#rh' : '#ch').innerHTML = hand.map((t, i) => `<button class="${i === sel ? 'sel' : ''}" data-i="${i}" aria-label="${ctx.E.PIECES[t].name}">${tile(t, i === sel ? rot : 0, 76)}</button>`).join('');
    b.setLegal(hand[sel] && !done ? ctx.E.legalCells({ board }, hand[sel]) : null);
  };
  const handEl = page.querySelector(k === 'r' ? '#rh' : '#ch');
  handEl.addEventListener('click', (e) => { const x = e.target.closest('[data-i]'); if (!x) return; sel = +x.dataset.i; rot = 0; ctx.AU.sfx('select'); paint(); });
  const turn = (d) => { const t = hand[sel]; if (!t || !ctx.E.isRoad(t)) return; const o = ctx.E.ROTATIONS[t]; rot = o[(o.indexOf(rot) + d + o.length) % o.length]; ctx.AU.sfx('rotate'); paint(); };
  page.querySelector('#rl')?.addEventListener('click', () => turn(-1));
  page.querySelector('#rr')?.addEventListener('click', () => turn(1));
  b.svg.addEventListener('wheel', (e) => { if (hand[sel] && ctx.E.isRoad(hand[sel])) { e.preventDefault(); turn(e.deltaY > 0 ? 1 : -1); } }, { passive: false });
  b.svg.addEventListener('contextmenu', (e) => { e.preventDefault(); turn(1); });
  b.svg.addEventListener('pointermove', (e) => { const id = e.target.closest('.hit')?.dataset.cell; const t = hand[sel]; b.ghost(t && !done && id && ctx.E.legalCells({ board }, t).includes(id) ? t : null, rot, id); });
  b.svg.addEventListener('click', (e) => {
    const id = e.target.closest('.hit')?.dataset.cell; const t = hand[sel];
    if (!id || !t || done) return;
    if (!ctx.E.legalCells({ board }, t).includes(id)) { ctx.AU.sfx('error'); return; }
    board[id] = ctx.E.isRoad(t) ? { t, rot } : { t };
    hand.splice(sel, 1); sel = 0; b.ghost(null);
    const { score } = b.render(board, { animate: true, quiet: true });
    ctx.AU.sfx('place');
    const say = page.querySelector(cfg.say);
    if (cfg.goal(score)) { done = true; say.classList.add('ok'); say.innerHTML = `<b>Muito bem!</b> ${cfg.ok}`; later(() => ctx.AU.sfx(k === 'c' ? 'complex' : 'gain_economico'), 350); }
    else { say.classList.remove('ok'); say.innerHTML = `<b>Quase.</b> ${k === 'r' ? 'As pontas do caminho precisam tocar a Casa e o Mercado. Gire antes de assentar.' : 'A igreja precisa tocar a praça e a taverna ao mesmo tempo.'} <button class="btn small ghost" data-again>Tentar de novo</button>`; say.querySelector('[data-again]').onclick = reset; }
    paint();
  });
  page.querySelector(k === 'r' ? '#rx' : '#cx').addEventListener('click', reset);
  reset();
}

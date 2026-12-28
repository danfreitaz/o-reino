// O Reino — Reino do Dia: as mesmas peças para todos, três poderes ao mesmo tempo, uma partida por dia.
// Tela própria, fora do palco fixo de 1920×1080, para ser legível no celular em pé.
import * as E from './engine.js';
import * as ART from './art.js';
import * as SC from './scene.js';
import * as AU from './audio.js';

const root = document.getElementById('dia');
const $ = (s) => root.querySelector(s);
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const MESES = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
const SEMANA = ['domingo', 'segunda-feira', 'terça-feira', 'quarta-feira', 'quinta-feira', 'sexta-feira', 'sábado'];
const SIGLA = { militar: '⚔️', economico: '💰', social: '🙏' };
const num = (n) => (n < 0 ? `−${-n}` : String(n));
const sgn = (n) => (n > 0 ? `+${n}` : num(n));
const icon = (p, size = 20) => SC.POW_ICON(p, size).replaceAll(ART.IVORY, ART.POWER_COLORS[p]);
const chip = (p, v) => `<span class="chip ${p}${v < 0 ? ' neg' : ''}">${v > 0 ? '+' : '−'}</span>`;

const D = { key: null, game: null, moves: [], view: null, sel: -1, rot: 0, aim: null, by: null, busy: false, weak: '', run: 0 };
let ctx = null; // { makeBoardView, onLeave } vindos de app.js

// ---------- Data e registro ----------
const dateParts = (key) => { const [y, m, d] = key.split('-').map(Number); return { d, mes: MESES[m - 1], sem: SEMANA[new Date(Date.UTC(y, m - 1, d)).getUTCDay()] }; };
const dateText = (key) => { const { d, mes } = dateParts(key); return `${d} de ${mes}`; };
const dayBefore = (key) => { const [y, m, d] = key.split('-').map(Number); return new Date(Date.UTC(y, m - 1, d - 1)).toISOString().slice(0, 10); };
const storeKey = (key) => `reino.dia.${key}`;
function load(key) {
  try { const s = JSON.parse(localStorage.getItem(storeKey(key))); return Array.isArray(s?.moves) ? s : null; } catch { return null; }
}
function save() {
  const res = D.game.result;
  const o = { v: E.DAY_VERSION, moves: D.moves, result: res && { totals: res.totals, total: res.pts[0] } };
  try { localStorage.setItem(storeKey(D.key), JSON.stringify(o)); } catch { toast('Este navegador não deixa guardar a partida. Se fechar a aba, ela se perde.'); }
}
// Refaz a partida a partir das jogadas guardadas
function replay(key, moves) {
  const game = E.newDayGame(key), ok = [];
  for (const m of moves) { if (!m || !E.applyAction(game, 0, m).ok) break; ok.push(m); }
  return { game, moves: ok };
}

// ---------- Moldura da tela ----------
function dateHTML(key) {
  const { d, mes, sem } = dateParts(key);
  return `<div class="d-date" role="img" aria-label="${d} de ${mes}, ${sem}">${SC.illuminatedLetter(mes[0].toUpperCase())}<div aria-hidden="true"><b>${mes.slice(1)}</b><span>dia ${d}<i>, ${sem}</i></span></div></div>`;
}
function sealsHTML(size) {
  return E.POWERS.map((p) => `<div class="d-seal ${p}" data-p="${p}">
    <div class="wax">${SC.sealSVG(p, { size })}<svg class="ring" viewBox="-56 -56 112 112" aria-hidden="true"><circle class="gold" r="51" pathLength="1"/><circle class="twist" r="51"/></svg><b class="val">0</b></div>
    <span class="nm">${E.POWER_NAMES[p]}</span></div>`).join('');
}
const SND_ON = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 9v6h4l6 5V4L7 9z" fill="currentColor"/><path d="M16 8q3 4 0 8M19 5q5 7 0 14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>';
const SND_OFF = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 9v6h4l6 5V4L7 9z" fill="currentColor"/><path d="M16 9l6 6M22 9l-6 6" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>';
const ROT = (d) => `<svg viewBox="0 0 24 24" aria-hidden="true"${d < 0 ? '' : ' style="transform:scaleX(-1)"'}><path d="M5 12a7 7 0 1 0 2-5" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"/><path d="M3 3v6h6" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linejoin="round"/></svg>`;

function boardSVG(id) {
  // Sem a moldura do atlas: no celular, cada pixel do mapa vale. Os rótulos ficam nos cantos vazios.
  return ART.mapSVG(60, { decor: false, id })
    .replace(/viewBox="[^"]*"/, 'viewBox="-342 -376 684 756"')
    .replace('<g class="terrain-layer">', `<g class="map-deco" aria-hidden="true"><text class="map-ink map-label" x="-328" y="-338" font-size="21">Serra</text><text class="map-ink map-label" x="-328" y="-314" font-size="21">Velha</text>
      <text class="map-ink map-label" x="328" y="338" text-anchor="end" font-size="21">Mar das</text><text class="map-ink map-label" x="328" y="362" text-anchor="end" font-size="21">Brumas</text></g><g class="terrain-layer">`);
}
function build() {
  root.innerHTML = `<div class="d-shell">
    <header class="d-head">
      <button class="btn icon ghost" id="d-back" aria-label="Voltar à entrada"><span class="b-ico ico-door"></span></button>
      ${dateHTML(D.key)}
      <div class="d-tools"><button class="btn icon ghost" id="d-rules" aria-label="Regras"><span class="b-ico ico-book"></span></button>
      <button class="btn icon ghost" id="d-sound"></button></div>
    </header>
    <section class="d-seals" aria-label="Placar">${sealsHTML(64)}<div class="d-total"><span>Total</span><b>0</b></div>
      <p>O poder mais fraco conta três vezes.</p></section>
    <div class="d-board">${boardSVG('dia-map')}<div class="d-fx" aria-hidden="true"></div><div class="d-ribbon" hidden></div></div>
    <section class="d-act wood" aria-live="polite"></section>
    <div class="d-hand wood" role="group" aria-label="Tua mão"></div>
  </div>
  <div class="d-ghost" aria-hidden="true"></div><div class="d-toast" role="status"></div>`;
  const svg = $('#dia-map');
  D.view = ctx.makeBoardView(svg, 60);
  svg.addEventListener('pointermove', (e) => { if (e.pointerType === 'mouse' && !drag.on) aimAt(cellAt(e.target), 'mouse'); });
  svg.addEventListener('pointerleave', (e) => { if (e.pointerType === 'mouse' && !drag.on) aimAt(null); });
  svg.addEventListener('click', (e) => { const id = cellAt(e.target); if (id) tap(id, pointer); });
  svg.addEventListener('wheel', (e) => { if (isRoadSel()) { e.preventDefault(); rotate(e.deltaY > 0 ? 1 : -1); } }, { passive: false });
  svg.addEventListener('contextmenu', (e) => { if (isRoadSel()) { e.preventDefault(); rotate(1); } });
  svg.addEventListener('keydown', (e) => { const id = cellAt(e.target); if (id && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); tap(id, 'key'); } });
  D.weak = '';
  paintSound();
}
const cellAt = (el) => el?.closest?.('#dia-map .hit')?.dataset.cell || null;
let pointer = 'mouse';
root.addEventListener('pointerdown', (e) => { pointer = e.pointerType || 'mouse'; }, true);
root.addEventListener('click', (e) => {
  const b = e.target.closest('button'); if (!b || b.disabled) return;
  if (b.matches('.btn')) AU.sfx('click');
  if (b.id === 'd-back' || b.id === 'c-home') leave();
  else if (b.id === 'd-rules') openRules();
  else if (b.id === 'd-sound') AU.setMuted(!AU.getState().muted);
  else if (b.id === 'd-ok') commit();
  else if (b.id === 'd-pass') play({ type: 'pass' });
  else if (b.dataset.rot) rotate(+b.dataset.rot);
  else if (b.id === 'c-copy') copyResult(b);
});
function paintSound() {
  const b = $('#d-sound'); if (!b) return;
  const m = AU.getState().muted;
  b.innerHTML = m ? SND_OFF : SND_ON; b.setAttribute('aria-label', m ? 'Devolver o som' : 'Silenciar tudo');
}
AU.onAudio(paintSound);

let toastT;
function toast(msg) {
  const t = $('.d-toast'); if (!t) return;
  t.textContent = msg; t.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('on'), 3000);
}
function where(id) { // centro de uma casa, relativo ao quadro do mapa
  const r = $(`#dia-map .hit[data-cell="${id}"]`).getBoundingClientRect(), b = $('.d-board').getBoundingClientRect();
  return [r.left + r.width / 2 - b.left, r.top + r.height / 2 - b.top, r.height];
}
function dust(id, n = 14) {
  if (reduced) return;
  const [x, y, h] = where(id);
  for (let i = 0; i < n; i++) {
    const p = document.createElement('i'), a = (Math.PI * 2 * i) / n + Math.random() * 0.4, d = h * (0.55 + Math.random() * 0.4);
    p.className = 'puff'; p.style.left = `${x - 5}px`; p.style.top = `${y + h * 0.2}px`;
    p.style.setProperty('--dx', `${Math.cos(a) * d}px`); p.style.setProperty('--dy', `${Math.sin(a) * d * 0.55}px`);
    $('.d-fx').appendChild(p); setTimeout(() => p.remove(), 800);
  }
}

// ---------- Placar: três selos e o fio de ouro ----------
function paintSeals(scope, totals) {
  const min = Math.min(...totals);
  E.POWERS.forEach((p, i) => {
    const el = scope.querySelector(`.d-seal.${p}`), v = el.querySelector('.val'), weak = totals[i] === min;
    if (v.textContent !== num(totals[i])) { v.textContent = num(totals[i]); v.classList.remove('bump'); void v.offsetWidth; v.classList.add('bump'); }
    el.classList.toggle('weak', weak);
    el.setAttribute('aria-label', `${E.POWER_NAMES[p]}: ${num(totals[i])}${weak ? ', o mais fraco' : ''}`); el.setAttribute('role', 'img');
  });
  const tot = scope.querySelector('.d-total b'); if (tot) tot.textContent = num(E.dayTotal(totals));
  return totals.map((t) => +(t === min)).join('');
}
function paintScore(delay = 0) {
  const totals = E.score(D.game.board, D.game.rules).totals;
  const weak = paintSeals($('.d-seals'), totals);
  if (D.weak && weak !== D.weak) setTimeout(() => AU.sfx('thread'), delay);
  D.weak = weak;
}

// ---------- Mão e barra de ação ----------
const hand = () => D.game.players[0].hand;
const selected = () => (D.sel >= 0 ? hand()[D.sel] : null);
const isRoadSel = () => !!selected() && E.isRoad(selected());
const playing = () => D.game && D.game.phase !== 'over' && !D.busy;
function legalFor(t) {
  if (!t || !playing() || (D.game.phase === 'portoFinal' && t !== 'porto')) return [];
  return E.legalCells(D.game, t);
}
function paintHand(fresh = false) {
  const h = hand();
  $('.d-hand').innerHTML = Array.from({ length: E.DEFAULT_RULES.handSize }, (_, i) => {
    const t = h[i]; if (!t) return '<span class="d-tile empty"></span>';
    const dim = !legalFor(t).length, sel = D.sel === i;
    return `<button class="d-tile${sel ? ' sel' : ''}${dim ? ' dim' : ''}${fresh && i === h.length - 1 ? ' enter' : ''}" data-i="${i}" aria-pressed="${sel}">${ART.tileIcon(t, sel ? D.rot : 0, 96)}<span>${E.PIECES[t].name}</span></button>`;
  }).join('');
}
const deltaOf = (t, id) => {
  const base = E.score(D.game.board, D.game.rules), sc = E.simulate(D.game.board, t, id, D.rot, D.game.rules);
  return { base, sc, d: sc.totals.map((v, i) => v - base.totals[i]) };
};
function relText(t) {
  if (E.isRoad(t)) return 'Liga as construções das pontas.';
  const by = { 1: [], '-1': [] };
  for (const p of E.PAIR_LIST) if (p.a === t || p.b === t) { const i = p.pts.findIndex((v) => v); by[p.pts[i]].push(`<span class="rel ${E.POWERS[i]}">${E.PIECES[p.a === t ? p.b : p.a].name}</span>`); }
  return `<b>+1</b> ${by[1].join(', ')}${by[-1].length ? ` <b class="neg">−1</b> ${by[-1].join(', ')}` : ''}`;
}
function paintAct() {
  const g = D.game, t = selected();
  let main, sub, btns = '';
  if (g.phase === 'over') { main = 'O reino está completo'; sub = 'O escriba molha a pena…'; }
  else if (D.busy) { main = 'A saída do dia'; sub = 'Três peças já têm lugar marcado.'; }
  else if (!t) { const n = E.legalCells(g, 'casa').length; main = 'Escolha uma peça da mão'; sub = `${n} terreno${n === 1 ? '' : 's'} livre${n === 1 ? '' : 's'}`; }
  else {
    const rots = E.isRoad(t) ? `<button class="btn icon" data-rot="-1" aria-label="Girar para a esquerda">${ROT(-1)}</button><button class="btn icon" data-rot="1" aria-label="Girar para a direita">${ROT(1)}</button>` : '';
    if (D.aim) {
      const { d } = deltaOf(t, D.aim);
      main = d.some((v) => v) ? d.map((v, i) => (v ? `<span class="dl ${E.POWERS[i]}">${E.POWER_NAMES[E.POWERS[i]]} ${sgn(v)}</span>` : '')).join(' ') : 'Sem efeito agora';
      sub = D.by === 'mouse' ? 'Clique para assentar' : 'Toque de novo para assentar';
      btns = rots + (D.by === 'mouse' ? '' : '<button class="btn prime" id="d-ok">Assentar</button>');
    } else { main = E.PIECES[t].name; sub = g.phase === 'portoFinal' ? 'Os terrenos acabaram. O porto no mar é a última jogada.' : relText(t); btns = rots; }
  }
  if (g.phase === 'portoFinal' && !D.aim) btns += '<button class="btn small" id="d-pass">Encerrar sem ele</button>';
  $('.d-act').innerHTML = `<div class="txt"><div class="main">${main}</div><div class="sub">${sub}</div></div>${btns ? `<div class="btns">${btns}</div>` : ''}`;
}
function paintLegal() {
  const ids = selected() ? legalFor(selected()) : [];
  D.view.setLegal(selected() ? ids : null);
  root.querySelectorAll('#dia-map .hit').forEach((h) => {
    const on = ids.includes(h.dataset.cell);
    if (on) { h.setAttribute('tabindex', '0'); h.setAttribute('role', 'button'); h.setAttribute('aria-label', `${E.CELLS[h.dataset.cell].kind === 'S' ? 'Mar' : 'Terreno'} ${h.dataset.cell}`); }
    else ['tabindex', 'role', 'aria-label'].forEach((a) => h.removeAttribute(a));
  });
}
function select(i, toggle = true) {
  if (!playing() || !hand()[i]) return;
  if (!legalFor(hand()[i]).length) return toast(D.game.phase === 'portoFinal' ? 'Agora só o porto pode ser jogado.' : 'Essa peça não tem onde entrar.');
  if (D.sel === i) { if (!toggle) return; D.sel = -1; } else { D.sel = i; AU.sfx('select'); }
  D.rot = 0;
  const keep = D.aim; D.aim = null;
  paintHand(); paintLegal(); aimAt(keep, D.by, true);
}
function rotate(d) {
  if (!isRoadSel()) return;
  const o = E.ROTATIONS[selected()]; D.rot = o[(o.indexOf(D.rot) + d + o.length) % o.length];
  AU.sfx('rotate'); paintHand(); aimAt(D.aim, D.by, true);
}

// ---------- Prévia e jogada ----------
// Toque: o primeiro mostra a prévia, o segundo confirma. Com o mouse, a prévia já aparece ao passar por cima.
function aimAt(id, by = null, force = false) {
  const t = selected();
  if (!t || !legalFor(t).includes(id)) id = null;
  if (id === D.aim && by === D.by && !force) return;
  D.aim = id; D.by = id ? by : null;
  $('.badge')?.remove();
  D.view.ghost(id && t, D.rot, id);
  if (id) {
    const { base, sc, d } = deltaOf(t, id);
    D.view.preview(sc, base);
    const [x, y, h] = where(id), b = document.createElement('div'), W = $('.d-board').clientWidth;
    b.className = 'badge'; b.style.top = `${Math.max(36, y - h * 0.5 - (drag.on ? 30 : 0))}px`; b.style.left = `${Math.min(W - 60, Math.max(60, x))}px`;
    b.innerHTML = d.some((v) => v) ? d.map((v, i) => (v ? `<span class="d ${v > 0 ? 'pos' : 'neg'}">${icon(E.POWERS[i])}${sgn(v)}</span>` : '')).join('') : '<span class="zero">sem efeito</span>';
    $('.d-fx').appendChild(b);
  } else D.view.preview(null);
  paintAct();
}
function tap(id, by) {
  if (!playing()) return;
  const t = selected();
  if (!t) return toast('Escolha primeiro uma peça da mão.');
  if (!legalFor(t).includes(id)) {
    const k = E.CELLS[id].kind; AU.sfx('error');
    return toast(t === 'porto' ? 'O porto só entra no mar.' : k === 'M' ? 'Montanhas não aceitam construção.' : k === 'S' ? 'O mar só aceita o porto.' : k === 'R' ? 'As rotas não aceitam construção.' : 'Esse terreno já está ocupado.');
  }
  if (D.aim === id) commit(); else { AU.sfx('hover'); aimAt(id, by); }
}
function commit() { if (D.aim && selected()) play({ type: 'place', piece: selected(), cell: D.aim, rot: D.rot }); }
function syncTabs() { // outra aba pode ter andado com o mesmo reino
  const disk = load(D.key);
  if (!disk || disk.moves.length <= D.moves.length) return false;
  start(D.key).then(() => toast('Este reino avançou em outra aba.')); return true;
}
function play(action) {
  if (!playing() || syncTabs()) return;
  const cx = E.score(D.game.board).complexes.length;
  if (!E.applyAction(D.game, 0, action).ok) return;
  D.moves.push(action); save();
  D.sel = -1; aimAt(null, null, true);
  const g = D.game, last = g.last;
  if (g.phase === 'portoFinal') D.sel = hand().indexOf('porto');
  if (!last.pass) {
    const { score } = D.view.render(g.board, { last: last.cell, quiet: true, rules: g.rules });
    const [x, y] = where(last.cell);
    const run = D.run;
    setTimeout(() => { if (run !== D.run) return; AU.sfx('place'); dust(last.cell, 10); }, reduced ? 0 : 250); // o Rei pode ter saído nesse meio-tempo
    last.delta.forEach((d, i) => { if (d) setTimeout(() => {
      if (run !== D.run) return;
      const f = document.createElement('div'); f.className = `floater ${E.POWERS[i]}${d < 0 ? ' neg' : ''}`; f.innerHTML = `${SC.POW_ICON(E.POWERS[i], 24)}${sgn(d)}`;
      f.style.left = `${x + (i - 1) * 40}px`; f.style.top = `${y - 16}px`; $('.d-fx')?.appendChild(f); setTimeout(() => f.remove(), 1400);
      AU.sfx(d > 0 ? `gain_${E.POWERS[i]}` : 'loss');
    }, 400 + i * 120); });
    if (score.complexes.length > cx) { AU.sfx('complex'); toast(`Complexo formado: ${E.COMPLEXES[score.complexes.at(-1).type].name}, +2`); }
    if (g.phase !== 'over') setTimeout(() => AU.sfx('draw'), 500);
  }
  paintScore(780); paintHand(!last.pass); paintLegal(); paintAct();
  if (g.phase === 'over') { const run = D.run; setTimeout(() => { if (run === D.run) chronicle(true); }, last.pass ? 500 : 1700); }
}

// ---------- Arrastar da mão ----------
const drag = { on: false, start: null, i: -1, id: null };
const lift = (e) => (e.pointerType === 'mouse' ? 0 : 58); // no toque, a peça vai acima do dedo, para dar para ver
root.addEventListener('pointerdown', (e) => {
  const b = e.target.closest('.d-tile[data-i]'); if (!b || drag.start) return;
  Object.assign(drag, { start: [e.clientX, e.clientY], i: +b.dataset.i, on: false, id: e.pointerId });
});
addEventListener('pointermove', (e) => {
  if (!drag.start || e.pointerId !== drag.id) return;
  if (!drag.on && Math.hypot(e.clientX - drag.start[0], e.clientY - drag.start[1]) > 8 && playing() && legalFor(hand()[drag.i]).length) {
    drag.on = true; select(drag.i, false);
    $('.d-ghost').innerHTML = ART.tileIcon(selected(), D.rot, 84); $('.d-ghost').classList.add('on');
  }
  if (!drag.on) return;
  const y = e.clientY - lift(e);
  $('.d-ghost').style.transform = `translate(${e.clientX}px, ${y}px) translate(-50%, -50%)`;
  aimAt(cellAt(document.elementFromPoint(e.clientX, y)), e.pointerType);
});
function endDrag(e, cancel) {
  if (!drag.start || e.pointerId !== drag.id) return;
  const was = drag.on; drag.start = null;
  setTimeout(() => { drag.on = false; }); // o clique que segue o arrasto não conta como toque
  $('.d-ghost')?.classList.remove('on');
  // Com o mouse, soltar assenta. No toque, a prévia fica e espera a confirmação: não há como desfazer.
  if (was && !cancel && e.pointerType === 'mouse') commit();
}
addEventListener('pointerup', (e) => endDrag(e, false));
addEventListener('pointercancel', (e) => endDrag(e, true));
root.addEventListener('click', (e) => { const b = e.target.closest('.d-tile[data-i]'); if (b && !drag.on) select(+b.dataset.i); });

addEventListener('keydown', (e) => {
  if (root.hidden || !D.game) return;
  const sheet = $('.d-sheet');
  if (sheet) { if (e.key === 'Escape') sheet.dismiss?.(); return; }
  if (/^[1-3]$/.test(e.key)) select(+e.key - 1);
  else if (/^q$/i.test(e.key)) rotate(-1);
  else if (/^[er]$/i.test(e.key)) rotate(1);
  else if (e.key === 'Escape' && D.sel >= 0) select(D.sel);
});

// ---------- Folhas: regras e pergunta ----------
function sheet(html, dismissable = true) {
  const el = document.createElement('section'); el.className = 'd-sheet'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true');
  el.innerHTML = `<div class="parch d-page">${html}</div>`;
  const back = document.activeElement;
  const shell = $('.d-shell'); shell.inert = true;
  el.close = () => { el.remove(); shell.inert = false; back?.focus?.({ preventScroll: true }); };
  if (dismissable) { el.dismiss = el.close; el.addEventListener('click', (e) => { if (e.target === el || e.target.closest('[data-close]')) el.close(); }); }
  root.appendChild(el); el.querySelector('button')?.focus({ preventScroll: true });
  return el;
}
function openRules() {
  AU.sfx('unroll');
  const col = (p, i) => {
    const li = E.PAIR_LIST.filter((x) => x.pts[i]).sort((a, b) => b.pts[i] - a.pts[i]).map((x) => `<li>${chip(p, x.pts[i])}${E.PIECES[x.a].name} e ${E.PIECES[x.b].name}</li>`).join('');
    const c = Object.values(E.COMPLEXES).find((x) => x.pts[i]);
    const need = c.need.every((n) => n === c.need[0]) ? 'três mercados' : c.need.map((n) => E.PIECES[n].name).join(', ');
    return `<div class="r-col"><h3 style="color:${ART.POWER_COLORS[p]}">${icon(p, 24)}${E.POWER_NAMES[p]}</h3><ul>${li}<li class="cx"><b>+2</b> ${c.name}: ${need}, juntos em triângulo</li></ul></div>`;
  };
  sheet(`<h2>As leis do dia</h2>
    <p>Assente uma peça, receba outra, até acabarem os 18 terrenos. Vizinhas somam ou tiram pontos, e você cuida dos <b>três poderes</b> de uma vez.</p>
    <p><b>Total:</b> a soma dos três, mais duas vezes o mais fraco. O fio de ouro mostra qual é.</p>
    <div class="r-cols">${E.POWERS.map(col).join('')}</div>
    <p>Ruas não pontuam: ligam o que está nas pontas, e ruas seguidas viram uma estrada só. A praça também liga tudo ao redor. O porto só entra no mar.</p>
    <p>Três peças já começam assentadas. A ordem é a mesma para todos, e vale <b>uma partida por dia</b>.</p>
    <button class="btn prime" data-close>Voltar ao reino</button>`);
}
function askYesterday() {
  return new Promise((res) => {
    const el = sheet(`<h2>Ficou obra parada</h2><p>O reino de ontem está pela metade. Quer terminá-lo antes de abrir o de hoje?</p>
      <div class="c-btns"><button class="btn prime" data-v="1">Terminar o de ontem</button><button class="btn ghost" data-v="">Abrir o de hoje</button></div>`, false);
    el.addEventListener('click', (e) => { const b = e.target.closest('[data-v]'); if (b) { el.close(); res(!!b.dataset.v); } });
  });
}

// ---------- Crônica (resultado) ----------
const FRASES = {
  'militar economico': 'Cofres cheios e portão sem guarda. Os ladrões agradecem.',
  'militar social': 'Todos se abraçam na praça. Ninguém olha a muralha.',
  'economico militar': 'As muralhas estão firmes. O soldo é que atrasou.',
  'economico social': 'Houve festa a noite toda. A conta chegou de manhã.',
  'social militar': 'O povo marcha direitinho. Cantar, já não canta.',
  'social economico': 'O povo reclama, mas os cofres estão cheios.',
};
function phrase(t) {
  const min = Math.min(...t), max = Math.max(...t);
  if (max - min <= 1) return 'Três poderes em paz. O escriba desconfia.';
  return FRASES[`${E.POWERS[t.indexOf(min)]} ${E.POWERS[t.indexOf(max)]}`];
}
function resultText() {
  const { totals, pts: [total] } = D.game.result;
  return `O Reino do Dia, ${dateText(D.key)}\n${E.POWERS.map((p, i) => `${SIGLA[p]} ${num(totals[i])}`).join('  ')}\nTotal ${num(total)}, ${E.dayRank(total)}\n${location.origin}/?dia`;
}
async function copyResult(btn) {
  const txt = resultText();
  try { await navigator.clipboard.writeText(txt); btn.textContent = 'Copiado'; setTimeout(() => { btn.textContent = 'Copiar resultado'; }, 2200); }
  catch { // sem permissão: mostra o texto já selecionado
    let a = $('.c-txt');
    if (!a) { a = document.createElement('textarea'); a.className = 'c-txt'; a.readOnly = true; a.rows = 4; a.setAttribute('aria-label', 'Resultado para copiar'); btn.parentElement.before(a); }
    a.value = txt; a.focus(); a.select(); toast('Copie o texto selecionado.');
  }
}
function chronicle(fresh) {
  const { totals, pts: [total] } = D.game.result, min = Math.min(...totals), rank = E.dayRank(total);
  $('.d-chron')?.close();
  const el = sheet(`<div class="c-head">${dateHTML(D.key)}</div>
    <div class="c-map">${boardSVG('dia-fin')}</div>
    <div class="c-body"><div class="c-seals">${sealsHTML(72)}</div>
      <p class="c-sum">${totals.map((v, i) => (i ? (v < 0 ? `− ${-v}` : `+ ${v}`) : num(v))).join(' ')}, e mais 2 × ${min < 0 ? `(${num(min)})` : min} do mais fraco</p>
      <div class="c-total"><span>Total</span><b>${num(total)}</b></div>
      <h2>${rank}</h2><p class="c-phrase">${phrase(totals)}</p>
      <div class="c-btns"><button class="btn prime big" id="c-copy">Copiar resultado</button><button class="btn ghost" id="c-home">Voltar à entrada</button></div>
      <p class="c-end">O reino de hoje está escrito. Volte amanhã.</p></div>`, false);
  el.classList.add('d-chron'); if (fresh) el.classList.add('fresh');
  if (D.key !== E.dayKey()) el.querySelector('.c-end').textContent = 'Este reino já virou história. O de hoje espera na entrada.';
  ctx.makeBoardView(el.querySelector('#dia-fin'), 60).render(D.game.board, { animate: false, quiet: true, rules: D.game.rules });
  paintSeals(el, totals);
  if (!fresh) return;
  AU.sfx('unroll');
  E.POWERS.forEach((_, i) => setTimeout(() => AU.sfx('seal'), reduced ? 0 : 700 + i * 260));
  setTimeout(() => AU.sfx(total >= 28 ? 'victory' : total >= 20 ? 'tie' : 'defeat'), 1900);
}

// ---------- Saída: três peças caem, uma de cada vez ----------
async function ceremony(run) {
  const board = { '0,0': D.game.board['0,0'] };
  D.busy = true; let skip = false;
  const onSkip = () => { skip = true; };
  root.addEventListener('pointerdown', onSkip, { once: true });
  const rib = $('.d-ribbon'); rib.hidden = false; rib.innerHTML = `<b>${dateText(D.key)}.</b> Hoje, todos recebem estas peças.`;
  D.view.render(board, { animate: false, quiet: true });
  paintHand(); paintAct();
  const pause = async (ms) => { for (let t = 0; t < ms && !skip && run === D.run; t += 50) await wait(50); };
  await pause(900);
  for (const id of E.OPENING_CELLS) {
    if (run !== D.run) return;
    board[id] = D.game.board[id];
    D.view.render(board, { animate: !skip, quiet: true });
    if (!skip && !reduced) {
      await pause(330); if (run !== D.run) return;
      dust(id, 18); const b = $('#dia-map'); b.classList.remove('quake'); void b.getBoundingClientRect(); b.classList.add('quake');
    }
    AU.sfx('thud');
    await pause(560);
  }
  await pause(700);
  root.removeEventListener('pointerdown', onSkip);
  if (run !== D.run) return;
  rib.hidden = true; D.busy = false;
}

// ---------- Abrir, retomar e sair ----------
async function start(key) {
  const run = ++D.run;
  const { game, moves } = replay(key, load(key)?.moves || []);
  Object.assign(D, { key, game, moves, sel: -1, rot: 0, aim: null, by: null, busy: false });
  drag.start = null; drag.on = false;
  build(); paintScore();
  if (!moves.length) { await ceremony(run); if (run !== D.run) return; }
  else D.view.render(game.board, { animate: false, last: game.last?.cell, quiet: true, rules: game.rules });
  if (game.phase === 'portoFinal') D.sel = hand().indexOf('porto');
  paintScore(); paintHand(); paintLegal(); paintAct();
  if (game.phase === 'over') chronicle(false);
}
export async function open(c) {
  ctx = c; root.hidden = false;
  const today = E.dayKey(), prev = dayBefore(today), old = load(prev);
  // A partida pertence ao dia em que começou, mesmo depois da meia-noite
  if (old?.moves.length && !old.result && !load(today)?.moves.length) {
    D.key = today; root.innerHTML = '<div class="d-shell"></div>';
    const run = ++D.run, yes = await askYesterday(); if (run !== D.run) return;
    return start(yes ? prev : today);
  }
  return start(today);
}
function leave() { D.run++; D.game = null; root.hidden = true; root.innerHTML = ''; ctx.onLeave(); }
addEventListener('storage', (e) => { if (!root.hidden && D.game && e.key === storeKey(D.key)) syncTabs(); });
document.addEventListener('visibilitychange', () => { // aba esquecida aberta: no dia seguinte, abre o reino novo
  if (!document.hidden && !root.hidden && D.game && D.key !== E.dayKey() && (D.game.phase === 'over' || !D.moves.length)) start(E.dayKey());
});

// O Reino — interface: telas, tabuleiro, salas online e partida solo.
import * as E from './engine.js';
import { decide, LEVELS, pickStyle } from './bot.js';
import * as ART from './art.js';
import * as SC from './scene.js';
import * as AU from './audio.js';
import { SETTINGS, PRESETS, defaults } from './config.js';

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

// ---------- Palco ----------
const stage = $('#stage');
let scale = 1;
function fit() {
  scale = Math.min(innerWidth / 1920, innerHeight / 1080);
  stage.style.transform = `translate(-50%, -50%) scale(${scale})`;
  stage.style.transformOrigin = '50% 50%';
  stage.style.left = '50%'; stage.style.top = '50%';
}
addEventListener('resize', fit); fit();
function toStage(cx, cy) { const r = stage.getBoundingClientRect(); return [(cx - r.left) / scale, (cy - r.top) / scale]; }

$('#defs defs').innerHTML = ART.defsMarkup();
document.head.insertAdjacentHTML('beforeend', `<style>.tflame{transform-box:fill-box;transform-origin:50% 100%;animation:flame 1s ease-in-out infinite alternate}</style>`);

// ---------- Utilidades de UI ----------
let toastT;
function toast(msg, err = false, ms = 3200) {
  const t = $('#toast'); t.textContent = msg; t.classList.toggle('err', err); t.classList.add('on');
  clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('on'), ms);
  if (err) AU.sfx('error');
}
let current = null;
function show(id) {
  if (current === id) return;
  $$('.screen').forEach((s) => s.classList.toggle('on', s.id === id));
  current = id;
  $('#minstrel').classList.toggle('in-game', id === 's-game');
  $('.day-phone').hidden = id !== 's-title'; // vive fora do palco: não some junto com a tela
  if (id === 's-title') { paintDayEntry(); lobbyConnect(); demo.start(); } else { lobbyClose(); demo.stop(); }
  AU.sfx('paper');
}
function ask(title, text, buttons) {
  return new Promise((res) => {
    const el = document.createElement('section');
    el.className = 'overlay'; el.style.cssText = 'display:grid;place-items:center;background:rgba(10,5,1,.7);z-index:65;animation:fade-in .25s both';
    el.innerHTML = `<div class="parch card" style="width:640px;padding:34px 40px;text-align:center;animation:pin-in .35s var(--e-settle)">
      <h3 style="font-family:var(--f-title);font-size:36px;margin-bottom:10px">${esc(title)}</h3><p style="font-size:22px;margin:0 0 24px">${text}</p>
      <div class="row" style="justify-content:center;gap:20px">${buttons.map((b, i) => `<button class="btn ${b.cls || ''}" data-i="${i}">${esc(b.label)}</button>`).join('')}</div></div>`;
    stage.appendChild(el);
    el.addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b) return; AU.sfx('click'); el.remove(); res(buttons[+b.dataset.i].v); });
    el.querySelector('button')?.focus();
  });
}
function puff(x, y, n = 10) {
  if (reduced) return;
  const fx = $('#fx');
  for (let i = 0; i < n; i++) {
    const p = document.createElement('i'); p.className = 'puff';
    const a = (Math.PI * 2 * i) / n + Math.random() * 0.4, d = 30 + Math.random() * 30;
    p.style.left = `${x}px`; p.style.top = `${y}px`;
    p.style.setProperty('--dx', `${Math.cos(a) * d}px`); p.style.setProperty('--dy', `${Math.sin(a) * d * 0.6}px`);
    fx.appendChild(p); setTimeout(() => p.remove(), 800);
  }
}
function floater(x, y, text, cls) {
  const f = document.createElement('div'); f.className = `floater ${cls}`; f.innerHTML = text;
  f.style.left = `${x}px`; f.style.top = `${y}px`; $('#fx').appendChild(f); setTimeout(() => f.remove(), 1400);
}

// Botões de giro e do menestrel com ícones SVG próprios
const ROT_L = '<svg viewBox="0 0 24 24"><path d="M5 12a7 7 0 1 0 2-5" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"/><path d="M3 3v6h6" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linejoin="round"/></svg>';
const ROT_R = '<svg viewBox="0 0 24 24"><path d="M19 12a7 7 0 1 1-2-5" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"/><path d="M21 3v6h-6" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linejoin="round"/></svg>';
$('#b-rot-l').innerHTML = ROT_L; $('#b-rot-r').innerHTML = ROT_R;
$('#m-prev').innerHTML = '<svg viewBox="0 0 24 24"><path d="M6 5v14M19 5L9 12l10 7z" fill="currentColor" stroke="currentColor" stroke-width="2"/></svg>';
$('#m-next').innerHTML = '<svg viewBox="0 0 24 24"><path d="M18 5v14M5 5l10 7-10 7z" fill="currentColor" stroke="currentColor" stroke-width="2"/></svg>';
const PLAY = '<svg viewBox="0 0 24 24"><path d="M7 4l13 8-13 8z" fill="currentColor"/></svg>';
const PAUSE = '<svg viewBox="0 0 24 24"><path d="M6 4h4v16H6zM14 4h4v16h-4z" fill="currentColor"/></svg>';

// ---------- Som: primeiro gesto e menestrel ----------
const unlockOnce = () => { AU.unlock(); };
addEventListener('pointerdown', unlockOnce, { capture: true });
addEventListener('keydown', unlockOnce, { capture: true });
$('#m-toggle').addEventListener('click', () => { AU.sfx('click'); $('#m-panel').hidden = !$('#m-panel').hidden; });
$('#m-play').addEventListener('click', () => AU.toggleRadio());
$('#m-prev').addEventListener('click', () => AU.nextTrack(-1));
$('#m-next').addEventListener('click', () => AU.nextTrack(1));
$('#m-vol').addEventListener('input', (e) => AU.setMusicVol(e.target.value / 100));
$('#m-sfx').addEventListener('input', (e) => AU.setSfxVol(e.target.value / 100));
$('#m-sfx').addEventListener('change', () => AU.sfx('select'));
$('#m-mute').addEventListener('click', () => AU.setMuted(!AU.getState().muted));
document.addEventListener('click', (e) => { if (!e.target.closest('#minstrel')) $('#m-panel').hidden = true; });
function paintMinstrel(s) {
  $('#m-name').textContent = s.name || '—';
  $('#m-state').textContent = !s.ready ? 'pronta para tocar — clique em qualquer lugar' : s.playing ? 'tocando agora' : 'em silêncio';
  $('#m-play').innerHTML = s.playing ? PAUSE : PLAY;
  $('#m-vol').value = Math.round(s.musicVol * 100); $('#m-sfx').value = Math.round(s.sfxVol * 100);
  $('#m-mute').textContent = s.muted ? 'Devolver o som' : 'Silenciar tudo';
  $('#minstrel').classList.toggle('playing', s.playing && !s.muted);
}
AU.onAudio(paintMinstrel); paintMinstrel(AU.getState());

// Sons de botões (delegado)
stage.addEventListener('click', (e) => { const b = e.target.closest('.btn, .preset, .seg button, .note button'); if (b && !b.disabled && !b.closest('#minstrel')) AU.sfx('click'); }, true);
stage.addEventListener('pointerenter', (e) => { if (e.target.matches?.('.btn.big, .hand-tile')) AU.sfx('hover'); }, true);

// ---------- Identidade ----------
// Cada aba é um jogador: o identificador vive na sessão da aba (sobrevive a recarregar, não é partilhado).
// Uma aba duplicada herda a sessão; o canal entre abas detecta o repetido e a aba mais nova troca de identidade.
const newPid = () => (crypto.randomUUID?.() || String(Math.random()).slice(2) + Date.now()).replace(/-/g, '');
let pid = sessionStorage.getItem('reino.pid') || newPid();
sessionStorage.setItem('reino.pid', pid);
try {
  const bc = new BroadcastChannel('reino-abas');
  const born = Date.now() + Math.random();
  bc.onmessage = (e) => {
    const m = e.data || {};
    if (m.t === 'quem' && m.pid === pid && m.born > born) bc.postMessage({ t: 'meu', to: m.born });
    else if (m.t === 'meu' && m.to === born) { pid = newPid(); sessionStorage.setItem('reino.pid', pid); }
  };
  bc.postMessage({ t: 'quem', pid, born });
} catch { /* navegador sem BroadcastChannel: segue com o da sessão */ }
const nameIn = $('#in-name');
nameIn.value = sessionStorage.getItem('reino.nome') ?? localStorage.getItem('reino.nome') ?? '';
nameIn.addEventListener('input', () => { AU.sfx('quill'); const v = nameIn.value.trim(); sessionStorage.setItem('reino.nome', v); localStorage.setItem('reino.nome', v); });
function myName() {
  const n = nameIn.value.replace(/[<>]/g, '').trim().slice(0, 18);
  if (!n) { const s = $('.name-scroll'); s.classList.remove('shake'); void s.offsetWidth; s.classList.add('shake'); nameIn.focus(); toast('Escreva teu nome no pergaminho antes de seguir.', true); return null; }
  return n;
}

// ================= ENTRADA =================
$('.cap-o').innerHTML = SC.illuminatedO();
$('.pw-trio').innerHTML = E.POWERS.map((p) => `<span class="pw"><span class="disc" style="background:${ART.POWER_COLORS[p]}">${SC.POW_ICON(p, 30)}</span>${E.POWER_NAMES[p]}</span>`).join('');

const boxes = $$('#code-boxes input');
boxes.forEach((b, i) => {
  b.addEventListener('input', () => { b.value = b.value.replace(/\D/g, '').slice(-1); AU.sfx('quill'); if (b.value && i < 3) boxes[i + 1].focus(); if (i === 3 && b.value) joinByCode(); });
  b.addEventListener('keydown', (e) => { if (e.key === 'Backspace' && !b.value && i > 0) boxes[i - 1].focus(); if (e.key === 'Enter') joinByCode(); });
  b.addEventListener('paste', (e) => { const t = (e.clipboardData.getData('text') || '').replace(/\D/g, '').slice(0, 4); if (t.length) { e.preventDefault(); t.split('').forEach((c, k) => (boxes[k].value = c)); if (t.length === 4) joinByCode(); } });
});
const codeValue = () => boxes.map((b) => b.value).join('');
$('#b-join').addEventListener('click', joinByCode);
$('#b-create').addEventListener('click', createRoom);
$('#b-solo').addEventListener('click', soloSetup);
$('#b-howto').addEventListener('click', () => openHowto());
$('#b-g-howto').addEventListener('click', () => openHowto());

async function joinByCode() {
  const code = codeValue();
  if (!/^\d{4}$/.test(code)) return toast('O código tem quatro números.', true);
  if (!myName()) return;
  try {
    const r = await fetch(`/api/rooms/${code}`); const b = await r.json();
    if (!r.ok) return toast(b.error || 'Não foi possível encontrar esse salão.', true);
    if (b.full && b.status === 'lobby') return toast('Todas as cadeiras deste salão estão ocupadas.', true);
    connectRoom(code);
  } catch { toast('O mensageiro não voltou. Verifique a conexão.', true); }
}
async function createRoom() {
  const n = myName(); if (!n) return;
  $('#b-create').disabled = true;
  try {
    const r = await fetch('/api/rooms', { method: 'POST' }); const b = await r.json();
    if (!r.ok) return toast(b.error || 'Falha ao convocar o conselho.', true);
    connectRoom(b.code);
  } catch { toast('O mensageiro não voltou. Verifique a conexão.', true); }
  finally { $('#b-create').disabled = false; }
}

// ---- Lista pública ao vivo ----
let lobbyWs = null, lobbyRetry = 0, lobbyWanted = false;
function lobbyConnect() {
  lobbyWanted = true;
  if (lobbyWs && lobbyWs.readyState <= 1) return;
  try { lobbyWs = new WebSocket(`${location.protocol === 'https:' ? 'wss' : 'ws'}://${location.host}/ws/lobby`); } catch { return; }
  lobbyWs.onmessage = (e) => { try { const m = JSON.parse(e.data); if (m.t === 'rooms') renderRooms(m.rooms); } catch { /* */ } };
  lobbyWs.onopen = () => (lobbyRetry = 0);
  lobbyWs.onclose = () => { if (lobbyWanted) setTimeout(lobbyConnect, Math.min(10000, 1000 * 2 ** lobbyRetry++)); };
}
function lobbyClose() { lobbyWanted = false; try { lobbyWs?.close(); } catch { /* */ } lobbyWs = null; }
let roomsShown = '';
function renderRooms(rooms) {
  const key = JSON.stringify(rooms); if (key === roomsShown) return; roomsShown = key;
  const el = $('#room-list');
  if (!rooms.length) {
    el.innerHTML = `<div class="nb-empty">${SC.emptyBoardArt()}<p>Nenhum salão aberto no reino.</p><p>Convoque o primeiro conselho e chame quem quiser disputar o trono.</p></div>`;
    return;
  }
  el.innerHTML = rooms.map((r, i) => `<article class="note parch" style="--tilt:${((i * 37) % 5) - 2}deg;animation-delay:${Math.min(i, 6) * 60}ms">
    <h4>${esc(r.name)}</h4>
    <div class="meta">Código <b>${esc(r.code)}</b> · ${esc(r.mode)}</div>
    <div class="chairs">${Array.from({ length: r.seats }, (_, k) => `<i class="${k < r.filled ? 'on' : ''}"></i>`).join('')}</div>
    <div class="row"><span class="tag ${r.status !== 'aguardando' ? 'busy' : ''}">${r.status === 'aguardando' ? `${r.seats - r.filled} vaga${r.seats - r.filled === 1 ? '' : 's'}` : 'em partida'}</span>
    <button class="btn small" data-code="${esc(r.code)}" ${r.status !== 'aguardando' || r.filled >= r.seats ? 'disabled' : ''}>Sentar-se</button></div></article>`).join('');
}
$('#room-list').addEventListener('click', (e) => {
  const b = e.target.closest('button[data-code]'); if (!b) return;
  if (!myName()) return;
  connectRoom(b.dataset.code);
});

// ---- Mapa vivo da entrada ----
const demo = (() => {
  let timer = null, g = null, rnd = E.rng(Date.now() & 0xffff), board = null;
  const el = $('#demo-map');
  function reset() {
    el.innerHTML = ART.mapSVG(46, { decor: true, id: 'demo' });
    board = makeBoardView(el.querySelector('svg'), 46);
    g = E.newGame({ players: [{ id: 'd', name: 'demo' }], seed: (rnd() * 1e9) | 0 });
    board.render(g.board, { animate: false });
  }
  function step() {
    if (!g || g.phase === 'over') { el.style.opacity = 0; setTimeout(() => { reset(); el.style.opacity = 1; }, 700); timer = setTimeout(step, 2600); return; }
    const v = E.viewFor(g, 0);
    E.applyAction(g, 0, decide(v, 'bom', 'cauteloso', rnd));
    board.render(g.board, { animate: true, quiet: true });
    timer = setTimeout(step, 1700 + rnd() * 900);
  }
  el.style.transition = 'opacity .7s';
  return {
    start() { if (timer) return; if (!g) reset(); timer = setTimeout(step, 1200); },
    stop() { clearTimeout(timer); timer = null; },
  };
})();
document.addEventListener('visibilitychange', () => { if (current === 's-title') { if (document.hidden) demo.stop(); else { paintDayEntry(); demo.start(); } } });

// ================= TABULEIRO (componente) =================
const FLAVOR = {
  castelo: 'A única peça que já nasce no reino. Não aceita construção em cima.',
  quartel: 'Defende o castelo e usa o porto para atacar. Com torre e porto, forma a Marinha.',
  torre: 'Bloqueia rotas e serve de farol ao porto. Taverna ao lado? Esquece o serviço.',
  casa: 'Lota as comunidades e enche a igreja. Mas quem gosta do lar vigiado por uma torre?',
  praca: 'Liga todas as construções ao redor (montanhas não). Lota mercados e confunde as torres.',
  taverna: 'Preferida dos marujos e militares, odiada pelos religiosos.',
  igreja: 'Odiada por taverneiros. Com praça e taverna, forma o Centro.',
  mercado: 'Onde as moedas giram. Exporta por rotas e pelo porto; fazendas o abastecem.',
  fazenda: 'Abastece o mercado e o porto. Sim, só isso.',
  porto: 'Só no mar. Com torre ao lado, ganha um farol; com taverna, os marujos se distraem.',
  caminho: 'Liga as construções nas duas pontas, mesmo distantes. Gire antes de assentar.',
  joelho: 'Uma curva que liga as construções nas duas pontas. Gire antes de assentar.',
  cruzamento: 'Três saídas: liga entre si as construções das três pontas.',
};
const VERB = { quartel: 'ergueu um Quartel', torre: 'levantou uma Torre', casa: 'construiu uma Casa', praca: 'abriu a Praça', taverna: 'abriu uma Taverna', igreja: 'consagrou a Igreja', mercado: 'montou um Mercado', fazenda: 'cultivou uma Fazenda', porto: 'ancorou o Porto', caminho: 'abriu um Caminho', joelho: 'abriu um Joelho', cruzamento: 'abriu um Cruzamento' };
const chip = (p, v) => `<span class="chip ${p}${v < 0 ? ' neg' : ''}" title="${E.POWER_NAMES[p]}">${v > 0 ? '+' : '−'}</span>`;
const deltaChips = (d) => d.map((v, i) => (v ? `<span style="white-space:nowrap">${chip(E.POWERS[i], v)}${Math.abs(v) > 1 ? `<small>${Math.abs(v)}</small>` : ''}</span>` : '')).join(' ');

function makeBoardView(svg, S) {
  const L = (c) => svg.querySelector(c);
  const pieceLayer = L('.piece-layer'), linkLayer = L('.link-layer'), cxLayer = L('.complex-layer'), fxLayer = L('.fx-layer');
  const markLayer = document.createElementNS('http://www.w3.org/2000/svg', 'g');
  markLayer.setAttribute('class', 'mark-layer'); pieceLayer.after(linkLayer); linkLayer.after(markLayer);
  const rendered = new Map();
  let lastScore = null;
  const pos = (id) => ART.cellXY(id, S);
  function render(board, { animate = true, last = null, quiet = false, rules } = {}) {
    // remove peças que sumiram (nova partida)
    for (const [id] of rendered) if (!board[id]) { pieceLayer.querySelector(`[data-p="${id}"]`)?.remove(); rendered.delete(id); }
    const added = [];
    for (const [id, p] of Object.entries(board)) {
      const key = `${p.t}:${p.rot || 0}`;
      if (rendered.get(id) === key) continue;
      pieceLayer.querySelector(`[data-p="${id}"]`)?.remove();
      const [x, y] = pos(id);
      const g = document.createElementNS('http://www.w3.org/2000/svg', 'g');
      g.setAttribute('class', 'piece'); g.dataset.p = id;
      const tf = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)`;
      g.style.transform = tf; g.style.setProperty('--pos', tf);
      g.innerHTML = ART.tileSVG(p.t, p.rot || 0, S);
      pieceLayer.appendChild(g);
      rendered.set(id, key);
      if (animate && !reduced) { g.classList.add('drop'); added.push(id); }
    }
    pieceLayer.querySelectorAll('.piece.last').forEach((g) => g.classList.remove('last'));
    if (last) pieceLayer.querySelector(`[data-p="${last}"]`)?.classList.add('last');
    const sc = E.score(board, rules);
    drawLinks(sc, added.length && animate);
    lastScore = sc;
    if (!quiet) added.forEach((id) => setTimeout(() => { const [sx, sy] = cellStage(id); puff(sx, sy + 20, 12); }, 330));
    return { added, score: sc };
  }
  function markSVG(pts, cls = '', feira = false) {
    const i = pts.findIndex((v) => v !== 0);
    if (i < 0) return feira ? `<circle class="base" r="${S * 0.15}" fill="#e2b955"/>` : '';
    const p = E.POWERS[i], v = pts[i];
    return `<circle class="base" r="${S * 0.17}" fill="${ART.POWER_COLORS[p]}" ${v < 0 ? 'stroke-dasharray="3 2"' : ''}/><text font-size="${S * 0.27}">${v > 0 ? '+' : '−'}</text>`;
  }
  function drawLinks(sc, pop, previewPairs) {
    let links = '', marks = '';
    const prevKeys = new Set((lastScore?.pairs || []).map((p) => `${p.a} ${p.b}`));
    for (const pr of sc.pairs) {
      const nz = pr.pts.some((v) => v) || pr.feira;
      if (pr.via === 'adj') {
        if (!nz) continue;
        const [ax, ay] = pos(pr.a), [bx, by] = pos(pr.b);
        const tf = `translate(${((ax + bx) / 2).toFixed(1)}px,${((ay + by) / 2).toFixed(1)}px)`;
        marks += `<g class="mark${pop && !prevKeys.has(`${pr.a} ${pr.b}`) ? ' pop' : ''}" style="transform:${tf};--pos:${tf}">${markSVG(pr.pts, '', pr.feira)}</g>`;
      } else {
        const [ax, ay] = pos(pr.a), [bx, by] = pos(pr.b);
        const mx = (ax + bx) / 2, my = (ay + by) / 2, dx = bx - ax, dy = by - ay, len = Math.hypot(dx, dy) || 1;
        const off = Math.min(S * 0.9, len * 0.18);
        const cx = mx - (dy / len) * off, cy = my + (dx / len) * off;
        const i = pr.pts.findIndex((v) => v);
        const cls = i < 0 ? 'zero' : E.POWERS[i];
        links += `<path class="link ${cls}" d="M${ax.toFixed(1)} ${ay.toFixed(1)} Q${cx.toFixed(1)} ${cy.toFixed(1)} ${bx.toFixed(1)} ${by.toFixed(1)}"/>`;
        if (i >= 0) {
          const qx = 0.25 * ax + 0.5 * cx + 0.25 * bx, qy = 0.25 * ay + 0.5 * cy + 0.25 * by;
          marks += `<g class="mark${pop && !prevKeys.has(`${pr.a} ${pr.b}`) ? ' pop' : ''}" style="transform:translate(${qx.toFixed(1)}px,${qy.toFixed(1)}px);--pos:translate(${qx.toFixed(1)}px,${qy.toFixed(1)}px)">${markSVG(pr.pts)}</g>`;
        }
      }
    }
    linkLayer.innerHTML = links; markLayer.innerHTML = marks;
    cxLayer.innerHTML = sc.complexes.map((c) => {
      const ps = c.cells.map(pos);
      const cx = ps.reduce((a, p) => a + p[0], 0) / 3, cy = ps.reduce((a, p) => a + p[1], 0) / 3;
      const name = E.COMPLEXES[c.type].name;
      return `<polygon class="cx-tri" points="${ps.map((p) => p.join(',')).join(' ')}"/>
        <g class="cx-lbl" transform="translate(${cx.toFixed(1)},${cy.toFixed(1)})"><rect x="-46" y="-15" width="92" height="30" rx="6"/><text>${name} +2</text></g>`;
    }).join('');
  }
  function preview(sc, base) {
    fxLayer.innerHTML = '';
    if (!sc) return;
    const had = new Set(base.pairs.map((p) => `${p.a} ${p.b}`));
    let out = '';
    for (const pr of sc.pairs) {
      if (had.has(`${pr.a} ${pr.b}`) && !pr.feira) continue;
      const i = pr.pts.findIndex((v) => v);
      const [ax, ay] = pos(pr.a), [bx, by] = pos(pr.b);
      const cls = i < 0 ? 'zero' : E.POWERS[i];
      out += `<path class="link preview ${cls}" d="M${ax} ${ay} L${bx} ${by}"/>`;
    }
    fxLayer.innerHTML = out;
  }
  function cellStage(id) {
    const hit = svg.querySelector(`.hit[data-cell="${id}"]`);
    const r = hit.getBoundingClientRect();
    return toStage(r.left + r.width / 2, r.top + r.height / 2);
  }
  function setLegal(ids) {
    svg.querySelectorAll('.cell.legal, .hit.legal').forEach((c) => c.classList.remove('legal'));
    svg.classList.toggle('selecting', !!ids);
    if (ids) ids.forEach((id) => { svg.querySelector(`.cell[data-cell="${id}"]`)?.classList.add('legal'); svg.querySelector(`.hit[data-cell="${id}"]`)?.classList.add('legal'); });
  }
  function ghost(t, rot, id) {
    svg.querySelector('.ghost')?.remove();
    if (!t || !id) return;
    const [x, y] = pos(id);
    const g = document.createElementNS('http://www.w3.org/2000/svg', 'g');
    g.setAttribute('class', 'ghost'); g.setAttribute('transform', `translate(${x},${y})`);
    g.innerHTML = ART.tileSVG(t, rot, S, { ghost: true });
    pieceLayer.after(g);
  }
  function reset() { pieceLayer.innerHTML = ''; rendered.clear(); lastScore = null; linkLayer.innerHTML = ''; cxLayer.innerHTML = ''; fxLayer.innerHTML = ''; markLayer.innerHTML = ''; }
  return { svg, S, render, preview, cellStage, setLegal, ghost, reset, drawLinks, get score() { return lastScore; } };
}

// ================= PARTIDA (solo e online) =================
const G = {
  mode: null, view: null, local: null, board: null, sel: -1, rot: 0, hover: null,
  opts: { preview: true, liveScore: true, openObjectives: false },
  shownMove: -1, wasMyTurn: false, overShown: false, timer: null, offset: 0, deadline: 0, deadlineTotal: 0,
  showLinks: true, soloPower: null, roomState: null,
};

function mountBoard() {
  if (G.board) return;
  $('#g-board').innerHTML = ART.mapSVG(60, { decor: true, id: 'board' });
  G.board = makeBoardView($('#board'), 60);
  const svg = G.board.svg;
  svg.addEventListener('pointermove', (e) => { if (!drag.on) hoverCell(e.target.closest('.hit')?.dataset.cell || null); });
  svg.addEventListener('pointerleave', () => { if (!drag.on) hoverCell(null); });
  svg.addEventListener('click', (e) => { const id = e.target.closest('.hit')?.dataset.cell; if (id) placeAt(id); });
  svg.addEventListener('wheel', (e) => { if (selectedPiece() && E.isRoad(selectedPiece())) { e.preventDefault(); rotate(e.deltaY > 0 ? 1 : -1); } }, { passive: false });
  svg.addEventListener('contextmenu', (e) => { if (selectedPiece() && E.isRoad(selectedPiece())) { e.preventDefault(); rotate(1); } });
}

const me = () => G.view?.me ?? 0;
const myHand = () => G.view?.players[me()]?.hand || [];
const myTurn = () => G.view && G.view.phase !== 'over' && G.view.turn === me();
const selectedPiece = () => (G.sel >= 0 ? myHand()[G.sel] : null);

function legalFor(t) {
  if (!t || !myTurn()) return [];
  if (G.view.phase === 'portoFinal' && t !== 'porto') return [];
  return E.legalCells({ board: G.view.board }, t);
}

function select(i) {
  const h = myHand();
  if (i < 0 || i >= h.length || G.sel === i) { G.sel = -1; }
  else { G.sel = i; G.rot = 0; AU.sfx('select'); }
  paintHand(); paintInfo(); refreshLegal(); hoverCell(G.hover);
}
function rotate(d) {
  const t = selectedPiece(); if (!t || !E.isRoad(t)) return;
  const opts = E.ROTATIONS[t];
  const k = (opts.indexOf(G.rot) + d + opts.length) % opts.length;
  G.rot = opts[k]; AU.sfx('rotate');
  paintHand(); hoverCell(G.hover);
}
function refreshLegal() {
  const t = selectedPiece();
  G.board?.setLegal(t ? legalFor(t) : null);
}

function hoverCell(id) {
  G.hover = id;
  const b = $('.badge'); if (b) b.remove();
  const t = selectedPiece();
  if (!G.board) return;
  if (!t || !id || !legalFor(t).includes(id)) { G.board.ghost(null); G.board.preview(null); return; }
  G.board.ghost(t, G.rot, id);
  if (!G.opts.preview) return;
  const base = E.score(G.view.board, G.view.rules);
  const sc = E.simulate(G.view.board, t, id, G.rot, G.view.rules);
  G.board.preview(sc, base);
  const d = sc.totals.map((v, i) => v - base.totals[i]);
  const [x, y] = G.board.cellStage(id);
  const el = document.createElement('div'); el.className = 'badge';
  el.style.left = `${x}px`; el.style.top = `${y - 46}px`;
  el.innerHTML = d.some((v) => v) ? d.map((v, i) => (v ? `<span class="d ${v > 0 ? 'pos' : 'neg'}">${SC.POW_ICON(E.POWERS[i], 22).replaceAll('#f6ead0', ART.POWER_COLORS[E.POWERS[i]])}${v > 0 ? '+' : '−'}${Math.abs(v)}</span>` : '')).join('') : '<span class="zero">sem efeito agora</span>';
  stage.appendChild(el);
}

function placeAt(id) {
  const t = selectedPiece();
  if (!myTurn()) { if (G.view && G.view.phase !== 'over') toast('Aguarde a sua vez.', true); return; }
  if (!t) { toast('Escolha uma peça da sua mão primeiro.', true); return; }
  if (!legalFor(t).includes(id)) {
    toast(t === 'porto' ? 'O porto só pode ser construído no mar.' : E.CELLS[id].kind === 'M' ? 'Montanhas não aceitam construção.' : E.CELLS[id].kind === 'S' ? 'O mar só aceita o porto.' : E.CELLS[id].kind === 'R' ? 'As rotas não aceitam construção.' : 'Esse terreno já está ocupado.', true);
    return;
  }
  const action = { type: 'place', piece: t, cell: id, rot: G.rot };
  G.sel = -1; G.board.ghost(null); G.board.preview(null); $('.badge')?.remove(); G.board.setLegal(null);
  if (G.mode === 'solo') {
    const r = E.applyAction(G.local, 0, action);
    if (!r.ok) return toast(r.error, true);
    applyView(E.viewFor(G.local, 0));
  } else {
    sendRoom({ t: 'move', action });
  }
}

// ---- Arrastar da mão para o tabuleiro ----
const drag = { on: false, start: null, idx: -1 };
$('#g-hand').addEventListener('pointerdown', (e) => {
  const b = e.target.closest('.hand-tile'); if (!b || b.classList.contains('empty')) return;
  drag.start = [e.clientX, e.clientY]; drag.idx = +b.dataset.i; drag.on = false;
  try { b.setPointerCapture(e.pointerId); } catch { /* */ }
});
$('#g-hand').addEventListener('pointermove', (e) => {
  if (!drag.start) return;
  const dx = e.clientX - drag.start[0], dy = e.clientY - drag.start[1];
  if (!drag.on && Math.hypot(dx, dy) > 8 && myTurn()) {
    drag.on = true;
    if (G.sel !== drag.idx) { G.sel = drag.idx; G.rot = 0; AU.sfx('select'); paintHand(); paintInfo(); refreshLegal(); }
    $('#drag-ghost').innerHTML = ART.tileIcon(selectedPiece(), G.rot, 110); $('#drag-ghost').classList.add('on');
  }
  if (drag.on) {
    const [x, y] = toStage(e.clientX, e.clientY);
    const gh = $('#drag-ghost'); gh.style.left = `${x}px`; gh.style.top = `${y}px`;
    const el = document.elementFromPoint(e.clientX, e.clientY);
    hoverCell(el?.closest?.('.hit')?.dataset.cell || null);
  }
});
$('#g-hand').addEventListener('pointerup', (e) => {
  if (!drag.start) return;
  const wasDrag = drag.on; drag.start = null; drag.on = false;
  $('#drag-ghost').classList.remove('on');
  if (wasDrag) {
    const el = document.elementFromPoint(e.clientX, e.clientY);
    const id = el?.closest?.('.hit')?.dataset.cell;
    if (id && legalFor(selectedPiece()).includes(id)) placeAt(id); else hoverCell(null);
  } else select(drag.idx);
});
$('#b-rot-l').addEventListener('click', () => rotate(-1));
$('#b-rot-r').addEventListener('click', () => rotate(1));
$('#b-links').addEventListener('click', () => {
  G.showLinks = !G.showLinks; $('#b-links').setAttribute('aria-pressed', String(G.showLinks));
  G.board?.svg.classList.toggle('nolinks', !G.showLinks);
});
$('#b-pass').addEventListener('click', () => {
  if (G.mode === 'solo') { E.applyAction(G.local, 0, { type: 'pass' }); applyView(E.viewFor(G.local, 0)); }
  else sendRoom({ t: 'move', action: { type: 'pass' } });
});
$('#b-g-leave').addEventListener('click', async () => {
  if (G.view?.phase !== 'over') {
    const ok = await ask('Deixar a partida?', G.mode === 'solo' ? 'O reino que você começou ficará por terminar.' : 'O conselheiro real assume tuas peças e joga por você até o fim.', [{ label: 'Ficar', v: false }, { label: 'Sair', v: true, cls: 'prime' }]);
    if (!ok) return;
  }
  leaveToTitle();
});

addEventListener('keydown', (e) => {
  if (current !== 's-game' || e.target.matches('input, select, textarea') || !$('#howto').hidden) return;
  if (/^[1-4]$/.test(e.key)) { const i = +e.key - 1; if (myTurn()) select(i); }
  else if (e.key === 'q' || e.key === 'Q') rotate(-1);
  else if (e.key === 'e' || e.key === 'E' || e.key === 'r' || e.key === 'R') rotate(1);
  else if (e.key === 'Escape') { if (G.sel >= 0) select(G.sel); }
  else if (e.key === '?') openHowto();
});

// ---- Pintura dos painéis ----
function paintHand() {
  const h = myHand(), max = G.view?.rules.handSize || 3;
  const el = $('#g-hand');
  const prevCount = +(el.dataset.count || 0), prevMove = +(el.dataset.move || -1);
  let html = '';
  for (let i = 0; i < max; i++) {
    const t = h[i];
    if (!t) { html += `<div class="hand-tile empty"></div>`; continue; }
    const dim = !myTurn() || legalFor(t).length === 0;
    const isNew = G.view.moveNo !== prevMove && i === h.length - 1 && h.length >= prevCount && prevMove >= 0 && G.view.last?.p === me();
    html += `<button class="hand-tile${G.sel === i ? ' sel' : ''}${dim ? ' dim' : ''}${isNew ? ' enter' : ''}" data-i="${i}" aria-label="${E.PIECES[t].name}${G.sel === i ? ' (selecionada)' : ''}">${ART.tileIcon(t, G.sel === i ? G.rot : 0, 96)}<span class="k">${i + 1}</span></button>`;
  }
  el.innerHTML = html;
  el.dataset.count = h.length; el.dataset.move = G.view?.moveNo ?? -1;
  $('#g-rot').classList.toggle('off', !(selectedPiece() && E.isRoad(selectedPiece())));
}
let infoHover = null;
$('#g-hand').addEventListener('pointerover', (e) => { const b = e.target.closest('.hand-tile'); infoHover = b && !b.classList.contains('empty') ? myHand()[+b.dataset.i] : null; paintInfo(); });
$('#g-hand').addEventListener('pointerleave', () => { infoHover = null; paintInfo(); });
function paintInfo() {
  const t = infoHover || selectedPiece();
  const el = $('#g-info');
  if (!t) {
    el.innerHTML = `<h4>Conselho do escriba</h4><p class="flav">${myTurn() ? 'Escolha uma peça da mão (ou arraste-a) e assente-a num terreno livre. Cada vizinhança soma ou tira pontos de um poder.' : 'Enquanto espera, observe as conexões: cada marca no mapa é um ponto ganho ou perdido.'}</p>
      <ul><li>${chip('militar', 1)} soma Militar</li><li>${chip('militar', -1)} tira Militar</li><li>${chip('economico', 1)} soma Econômico</li><li>${chip('social', 1)} soma Social</li></ul>`;
    return;
  }
  const P = E.PIECES[t];
  const rel = E.PAIR_LIST.filter((p) => p.a === t || p.b === t).map((p) => {
    const other = p.a === t ? p.b : p.a; const i = p.pts.findIndex((v) => v);
    return `<li>${chip(E.POWERS[i], p.pts[i])} ${E.PIECES[other].name}</li>`;
  });
  const cx = Object.values(E.COMPLEXES).filter((c) => c.need.includes(t)).map((c) => `<li style="grid-column:1/-1">✦ <b>${c.name}</b>: ${c.need.map((n) => E.PIECES[n].name).join(' + ')} unidos dão +2</li>`);
  el.innerHTML = `<h4>${P.power ? SC.POW_ICON(P.power, 26).replaceAll('#f6ead0', ART.POWER_COLORS[P.power]) : ''}${P.name}</h4>
    <p class="flav">${FLAVOR[t] || ''}</p><ul>${rel.join('') || (E.isRoad(t) ? '<li style="grid-column:1/-1">Não pontua sozinha: liga as construções das pontas.</li>' : '')}${cx.join('')}</ul>`;
}
function paintSeal() {
  const v = G.view, p = v.players[me()];
  const name = E.POWER_NAMES[p.power];
  $('#g-seal').innerHTML = `${SC.sealSVG(p.power, { size: 112 })}<div><h3>${G.mode === 'solo' ? 'Teu objetivo' : 'Teu selo secreto'}</h3><div class="pname" style="color:${ART.POWER_COLORS[p.power]}">${name}</div>
    <p>${G.mode === 'solo' ? 'Some o máximo de pontos deste poder até o reino se completar.' : G.opts.openObjectives ? 'Os selos estão à mostra: todos sabem quem luta por quê.' : 'Ninguém sabe por qual poder você luta. Blefe à vontade.'}</p></div>`;
}
const shownVals = [null, null, null];
function paintPowers(totalsOverride) {
  const v = G.view;
  const totals = totalsOverride || E.score(v.board, v.rules).totals;
  const owners = {};
  v.players.forEach((p) => { if (p.power) owners[p.power] = p; });
  const hideScore = !G.opts.liveScore && v.phase !== 'over' && !totalsOverride;
  const el = $('#g-powers');
  if (!el.children.length) el.innerHTML = E.POWERS.map((p) => `<div class="power ${p}"><span class="disc">${SC.POW_ICON(p, 34)}</span><div><div class="nm">${E.POWER_NAMES[p]}</div><div class="own"></div></div><div class="val">0</div></div>`).join('');
  E.POWERS.forEach((p, i) => {
    const row = el.children[i];
    const o = owners[p];
    row.classList.toggle('mine', v.players[me()].power === p);
    row.querySelector('.own').textContent = o ? (v.players.indexOf(o) === me() ? (G.mode === 'solo' ? 'teu objetivo' : 'teu poder') : `de ${o.name}`) : (G.mode === 'solo' ? '' : v.players.length === 2 ? 'de alguém… ou de ninguém' : 'de alguém à mesa');
    row.classList.toggle('hidden', hideScore);
    const val = row.querySelector('.val');
    const txt = hideScore ? '?' : String(totals[i]);
    if (val.textContent !== txt) {
      val.textContent = txt;
      if (shownVals[i] !== null && !hideScore) { val.classList.remove('bump'); void val.offsetWidth; val.classList.add('bump'); }
    }
    shownVals[i] = totals[i];
  });
}
function paintPlayers() {
  const v = G.view;
  const room = G.roomState;
  $('#g-players').innerHTML = v.players.map((p, i) => {
    const seat = room ? room.seats[room.seatOf[i]] : null;
    const away = seat && seat.kind === 'human' && !seat.connected;
    const sub = i === me() ? (G.mode === 'solo' ? 'governando sozinho' : 'você') : p.bot ? `bot ${LEVELS[p.bot]?.name || ''}` : away ? 'ausente — o conselheiro joga' : 'à mesa';
    const known = p.power;
    return `<div class="pl${v.turn === i && v.phase !== 'over' ? ' turn' : ''}" data-i="${i}">${SC.candleSVG()}
      <div><div class="nm">${esc(p.name)}</div><div class="sub">${sub}${known && i !== me() ? ` · <span style="color:${ART.POWER_COLORS[known]};filter:brightness(1.6)">${E.POWER_NAMES[known]}</span>` : ''}</div></div>
      <div class="hc" title="${p.handCount} peças na mão">${'<i></i>'.repeat(p.handCount)}</div></div>`;
  }).join('') + (G.mode === 'online' ? `<div class="reacts">${['salve', 'hum', 'bravo', 'ai'].map((k) => `<button data-react="${k}">${REACT[k]}</button>`).join('')}</div>` : '');
}
const REACT = { salve: 'Salve!', hum: 'Hum…', bravo: 'Bravo!', ai: 'Ai de mim!' };
$('#g-players').addEventListener('click', (e) => { const b = e.target.closest('[data-react]'); if (b) sendRoom({ t: 'react', k: b.dataset.react }); });

function paintTurn() {
  const v = G.view, el = $('#g-turn');
  const mine = myTurn();
  let who, sub;
  if (v.phase === 'over') { who = 'O reino está completo'; sub = 'Contando as conexões…'; }
  else if (mine) { who = v.phase === 'portoFinal' ? 'Última chance do porto' : 'Tua vez'; sub = v.phase === 'portoFinal' ? 'Construa o porto no mar ou encerre.' : `Escolha uma peça e um terreno · ${18 - E.TERRAIN_IDS.filter((id) => v.board[id]).length} terrenos livres`; }
  else { const p = v.players[v.turn]; who = `Vez de ${esc(p.name)}`; sub = p.bot ? 'O bot está pensando…' : 'Aguardando a jogada…'; }
  const frac = G.deadline ? Math.max(0, (G.deadline - (Date.now() + G.offset)) / G.deadlineTotal) : 1;
  el.className = `turn-banner${mine ? ' mine' : ''}`;
  el.innerHTML = `${SC.hourglassSVG(frac)}<div><div class="who">${who}</div><div class="sub">${sub}</div></div>`;
  $('#g-porto').hidden = !(mine && v.phase === 'portoFinal');
}
function paintBag() {
  const n = G.view.bagCount;
  $('#g-bag').innerHTML = `${SC.bagSVG(n)}<div class="cnt">${n}</div><div class="cap">${n === 1 ? 'peça no saco' : 'peças no saco'}</div>`;
}
function paintLog() {
  const v = G.view;
  const items = v.log.slice(-40).reverse().map((m) => {
    const p = v.players[m.p];
    if (m.pass) return `<li><b>${esc(p.name)}</b> guardou o porto e encerrou o reino.</li>`;
    return `<li><b>${esc(p.name)}</b> ${VERB[m.piece] || 'construiu'} ${deltaChips(m.delta)}</li>`;
  });
  $('#g-log').innerHTML = items.join('') || '<li><i>O reino aguarda a primeira pedra.</i></li>';
}

// Aplica uma nova visão da partida (local ou do servidor)
function applyView(v, roomState) {
  const prev = G.view;
  G.view = v; if (roomState) G.roomState = roomState;
  mountBoard();
  const newGame = !prev || v.moveNo < prev.moveNo || (prev.players.length !== v.players.length);
  if (newGame) { G.board.reset(); G.shownMove = -1; G.overShown = false; G.sel = -1; $('#g-powers').innerHTML = ''; shownVals.fill(null); $('#result').hidden = true; G.board.svg.classList.toggle('nolinks', !G.showLinks); }
  const animate = !newGame;
  const { added, score } = G.board.render(v.board, { animate, last: v.last?.cell, rules: v.rules });
  // efeitos da última jogada
  if (animate && v.last && v.last.n !== G.shownMove && !v.last.pass) {
    const id = v.last.cell;
    if (added.includes(id)) {
      setTimeout(() => AU.sfx('place'), 250);
      const [x, y] = G.board.cellStage(id);
      const prevCx = E.score(prev.board, prev.rules).complexes.length;
      v.last.delta.forEach((d, i) => { if (d) setTimeout(() => { floater(x + (i - 1) * 34, y - 20, `${SC.POW_ICON(E.POWERS[i], 26)}${d > 0 ? '+' : '−'}${Math.abs(d)}`, `${E.POWERS[i]}${d < 0 ? ' neg' : ''}`); AU.sfx(d > 0 ? `gain_${E.POWERS[i]}` : 'loss'); }, 420 + i * 120); });
      if (score.complexes.length > prevCx) setTimeout(() => { AU.sfx('complex'); toast(`Complexo formado: ${E.COMPLEXES[score.complexes[score.complexes.length - 1].type].name}! +2`); }, 700);
    }
    if (v.last.p === me() && v.bagCount < (prev?.bagCount ?? 99)) setTimeout(() => AU.sfx('draw'), 500);
  }
  G.shownMove = v.last?.n ?? -1;
  if (G.sel >= myHand().length) G.sel = -1;
  paintSeal(); paintPowers(); paintPlayers(); paintTurn(); paintBag(); paintLog(); paintHand(); paintInfo(); refreshLegal();
  const mine = myTurn();
  if (mine && !G.wasMyTurn && v.phase !== 'over') {
    setTimeout(() => { AU.sfx('yourTurn'); const t = $('#g-turn'); t.classList.add('pop'); }, prev ? 600 : 200);
  }
  G.wasMyTurn = mine;
  if (v.phase === 'over' && !G.overShown) { G.overShown = true; setTimeout(() => tally(), 900); }
}

// Relógio da ampulheta
setInterval(() => {
  if (current !== 's-game' || !G.view || !G.deadline || G.view.phase === 'over') return;
  const left = (G.deadline - (Date.now() + G.offset)) / 1000;
  paintTurn();
  if (myTurn() && left <= 10 && left > 0 && Math.ceil(left) !== G.lastTick) { G.lastTick = Math.ceil(left); AU.sfx('tick'); }
}, 500);

// ================= CONTAGEM FINAL E RESULTADO =================
let skipTally = false;
async function tally() {
  const v = G.view; skipTally = false;
  const sc = E.score(v.board, v.rules);
  const items = [...sc.pairs.filter((p) => p.pts.some((x) => x)), ...sc.complexes.map((c) => ({ cx: c, pts: c.pts }))];
  const running = [0, 0, 0];
  paintPowers(running.slice());
  const hint = document.createElement('div'); hint.className = 'skip-hint'; hint.textContent = 'Clique para pular a contagem';
  stage.appendChild(hint);
  const onSkip = () => (skipTally = true);
  stage.addEventListener('pointerdown', onSkip, { once: true });
  const step = Math.max(70, Math.min(190, 4200 / Math.max(1, items.length)));
  let lastSnd = 0;
  for (const it of items) {
    if (skipTally) break;
    it.pts.forEach((x, i) => (running[i] += x));
    paintPowers(running.slice());
    const i = it.pts.findIndex((x) => x);
    let x, y;
    if (it.cx) { const ps = it.cx.cells.map((c) => G.board.cellStage(c)); x = ps.reduce((a, p) => a + p[0], 0) / 3; y = ps.reduce((a, p) => a + p[1], 0) / 3; }
    else { const a = G.board.cellStage(it.a), b = G.board.cellStage(it.b); x = (a[0] + b[0]) / 2; y = (a[1] + b[1]) / 2; }
    floater(x, y, `${it.pts[i] > 0 ? '+' : '−'}${Math.abs(it.pts[i])}`, `${E.POWERS[i]}${it.pts[i] < 0 ? ' neg' : ''}`);
    const now = performance.now();
    if (now - lastSnd > 110) { AU.sfx(it.cx ? 'complex' : it.pts[i] > 0 ? `gain_${E.POWERS[i]}` : 'loss'); lastSnd = now; }
    await wait(it.cx ? 600 : step);
  }
  stage.removeEventListener('pointerdown', onSkip);
  hint.remove();
  paintPowers(sc.totals);
  await wait(skipTally ? 100 : 500);
  showResult();
}

const pl = (n) => `${n} ponto${Math.abs(n) === 1 ? '' : 's'}`;
const RANKS = [[0, 'Escudeiro'], [4, 'Cavaleiro'], [7, 'Barão'], [10, 'Conde'], [13, 'Duque'], [16, 'Rei']];

// ---- Pódio e feitos da partida ----
const ROMAN = ['', 'I', 'II', 'III'];
const FEAT_ICON = {
  obras: '<path d="M-14 16 4-2M-2-14l14 14-6 6-14-14zM-2-14l6-6 6 6" fill="none" stroke="currentColor" stroke-width="3.4" stroke-linejoin="round" stroke-linecap="round"/>',
  golpes: '<path d="M14-16 4-6l-14 14 4 4L8-2l10-10zM-12 4l8 8M-16 10l6 6" fill="none" stroke="currentColor" stroke-width="3.4" stroke-linejoin="round" stroke-linecap="round"/>',
  favores: '<path d="M-14-4h28v18h-28zM-16-10h32v6h-32zM0-10v24M0-10c-4-10-14-8-10-1M0-10c4-10 14-8 10-1" fill="none" stroke="currentColor" stroke-width="3" stroke-linejoin="round"/>',
  melhor: '<path d="M0-17 5-5 18-4 8 4 11 17 0 10-11 17-8 4-18-4-5-5z" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linejoin="round"/>',
};
const fIcon = (k) => `<svg class="f-ico" viewBox="-22 -22 44 44" aria-hidden="true">${FEAT_ICON[k]}</svg>`;
const sgn = (n) => (n > 0 ? '+' + n : n < 0 ? '−' + -n : '0');
const joinNames = (ids, v) => ids.map((i) => `<b>${esc(v.players[i].name)}</b>`).join(' e ');
function podiumHTML(v, res) {
  const pl = E.placings(res.pts);
  const places = [...new Set(pl)].sort((x, y) => x - y);
  const order = [places[1], places[0], places[2]].filter((x) => x !== undefined);
  let k = 0;
  const steps = order.map((place) => {
    const ids = pl.map((x, i) => (x === place ? i : -1)).filter((i) => i >= 0);
    const ppl = ids.map((i) => { const p = v.players[i]; const dl = 1 + (k++) * 0.45;
      return `<div class="res-p pod-p${place === 1 ? ' winner' : ''}"><span style="--dl:${dl}s;display:block">${SC.sealSVG(p.power, { cracked: true, size: 92 })}</span>
        <h4>${esc(p.name)}</h4><div class="pw" style="color:${ART.POWER_COLORS[p.power]}">${E.POWER_NAMES[p.power]}</div><div class="pts">${res.pts[i]}</div></div>`; }).join('');
    return `<div class="step p${place}"><div class="ppl">${ppl}</div><div class="block"><span>${ROMAN[place]}</span>${ids.length > 1 ? '<em>empate</em>' : ''}</div></div>`;
  }).join('');
  return `<div class="podium">${steps}</div>`;
}
function featsHTML(v, res) {
  const st = E.matchStats(v.log, v.players);
  const pl = E.placings(res.pts);
  const ids = v.players.map((_, i) => i).sort((x, y) => pl[x] - pl[y]);
  const rows = ids.map((i) => { const p = v.players[i], s = st[i];
    return `<tr><td class="who"><i style="background:${ART.POWER_COLORS[p.power]}"></i>${esc(p.name)}</td><td class="up">${sgn(s.obras)}</td><td class="down">${s.golpes ? '−' + s.golpes : '0'}</td><td class="gift">${s.favores ? '+' + s.favores : '0'}</td></tr>`; }).join('');
  const top = (key) => { const mx = Math.max(...st.map((s) => s[key])); return mx > 0 ? { mx, ids: st.map((s, i) => (s[key] === mx ? i : -1)).filter((i) => i >= 0) } : null; };
  const ob = top('obras'), go = top('golpes'), fa = top('favores');
  let best = null; st.forEach((s, i) => { if (s.melhor && (!best || s.melhor.val > best.m.val)) best = { i, m: s.melhor }; });
  const hon = [];
  hon.push(ob ? `<li>${fIcon('obras')}<span><b class="t">Mestre de Obras</b>${joinNames(ob.ids, v)} ergueu ${ob.mx} ponto${ob.mx > 1 ? 's' : ''} para si com peças do próprio poder.</span></li>`
    : `<li>${fIcon('obras')}<span><b class="t">Mestre de Obras</b>Ninguém lucrou com as próprias peças.</span></li>`);
  hon.push(go ? `<li>${fIcon('golpes')}<span><b class="t">Sabotador</b>${joinNames(go.ids, v)} tirou ${go.mx} ponto${go.mx > 1 ? 's' : ''} dos rivais usando peças alheias.</span></li>`
    : `<li>${fIcon('golpes')}<span><b class="t">Sabotador</b>Ninguém usou peças alheias contra os rivais.</span></li>`);
  if (fa) hon.push(`<li>${fIcon('favores')}<span><b class="t">Benfeitor sem querer</b>${joinNames(fa.ids, v)} deu ${fa.mx} ponto${fa.mx > 1 ? 's' : ''} de presente aos rivais.</span></li>`);
  if (best) { const p = v.players[best.i], m = best.m; const parts = [];
    if (m.own) parts.push(`${sgn(m.own)} ${E.POWER_NAMES[p.power]}`); if (m.harm) parts.push(`−${m.harm} aos rivais`);
    hon.push(`<li>${fIcon('melhor')}<span><b class="t">Lance da partida</b><b>${esc(p.name)}</b>, com ${E.PIECES[m.piece].name === 'Praça' ? 'a' : 'um' + (['casa', 'torre', 'taverna', 'igreja', 'fazenda', 'praca'].includes(m.piece) ? 'a' : '')} ${E.PIECES[m.piece].name}: ${parts.join(' e ')}.</span></li>`); }
  return `<div class="feats"><h3>Feitos da partida</h3>
    <table><thead><tr><th></th><th title="Pontos para si com peças do próprio poder">${fIcon('obras')}Obras próprias</th><th title="Pontos tirados dos rivais com peças de outros poderes">${fIcon('golpes')}Golpes com peças alheias</th><th title="Pontos dados aos rivais">${fIcon('favores')}Favores aos rivais</th></tr></thead><tbody>${rows}</tbody></table>
    <ul class="honors">${hon.join('')}</ul><p class="f-note">Estimado pela variação dos pontos no momento de cada jogada.</p></div>`;
}
function soloFeats(v) {
  const s = E.matchStats(v.log, v.players)[0];
  const best = s.melhor ? ` · Melhor lance: ${E.PIECES[s.melhor.piece].name}, ${sgn(s.melhor.own)}` : '';
  return `<p class="solo-feats">Com peças do teu poder: <b>${sgn(s.obras)}</b> · Com peças alheias: <b>${sgn(s.alheias)}</b>${best}</p>`;
}
function showResult() {
  const v = G.view, res = v.result, el = $('#result');
  const meI = me(), myP = v.players[meI];
  let head, verdict, body = '', snd;
  if (v.players.length === 1) {
    const pts = res.pts[0];
    const rank = (RANKS.filter(([n]) => pts >= n).pop() || RANKS[0])[1];
    const key = `reino.recorde.${myP.power}`;
    const rec = +(localStorage.getItem(key) || -99);
    const isRec = pts > rec; if (isRec) localStorage.setItem(key, pts);
    head = `<h2 class="win">${rank}</h2>`;
    verdict = `O poder ${E.POWER_NAMES[myP.power]} somou <b>${pl(pts)}</b> no reino.`;
    body = `<div class="res-players"><div class="res-p winner">${SC.sealSVG(myP.power, { size: 130 })}<h4>${esc(myP.name)}</h4><div class="pts" style="color:${ART.POWER_COLORS[myP.power]}">${pts}</div></div></div>
      ${soloFeats(v)}<p class="record ${isRec ? 'new' : ''}">${isRec ? (rec === -99 ? 'Primeiro recorde registrado neste poder!' : `Novo recorde! O anterior era ${rec}.`) : `Teu recorde no poder ${E.POWER_NAMES[myP.power]}: ${rec}.`}</p>`;
    snd = pts >= 10 ? 'victory' : 'tie';
  } else {
    const iWon = res.winners.includes(meI);
    const names = res.winners.map((i) => `<b>${esc(v.players[i].name)}</b>`).join(' e ');
    if (res.tie) { head = `<h2>Empate no trono</h2>`; verdict = `${names} dividem o reino, com ${pl(res.pts[res.winners[0]])} cada.`; snd = 'tie'; }
    else { const w = v.players[res.winners[0]]; head = `<h2 class="win">${iWon ? 'O reino é teu!' : `${esc(w.name)} governa`}</h2>`; verdict = `O poder <b style="color:${ART.POWER_COLORS[w.power]}">${E.POWER_NAMES[w.power]}</b> prevaleceu com ${pl(res.pts[res.winners[0]])}.`; snd = iWon ? 'victory' : 'defeat'; }
    body = podiumHTML(v, res) + featsHTML(v, res);
    v.players.forEach((_, i) => setTimeout(() => AU.sfx('crack'), 1000 + i * 500 + 450));
  }
  const tallyRow = `<div class="res-tally">${E.POWERS.map((p, i) => `<div class="tal ${p}"><span class="disc">${SC.POW_ICON(p, 26)}</span><span class="nm">${E.POWER_NAMES[p]}</span><b class="val">${res.totals[i]}</b></div>`).join('')}</div>`;
  const btns = G.mode === 'solo'
    ? `<button class="btn prime big" id="r-again">Governar de novo</button><button class="btn" id="r-board">Ver o mapa</button><button class="btn ghost" id="r-home">Voltar à entrada</button>`
    : `<button class="btn prime big" id="r-again">Revanche no mesmo salão</button><button class="btn" id="r-board">Ver o mapa</button><button class="btn ghost" id="r-home">Deixar o salão</button>`;
  el.innerHTML = `<div class="proclaim parch${v.players.length > 1 ? ' wide' : ''}"><div class="kicker">PROCLAMAÇÃO REAL</div>${head}<p class="verdict">${verdict}</p>${v.players.length > 1 ? `<div class="res-grid">${body}</div>` : body}${tallyRow}<div class="res-btns">${btns}</div></div>`;
  el.hidden = false;
  AU.sfx('unroll');
  setTimeout(() => AU.sfx(snd), 500);
  if (snd === 'victory') confetti();
  $('#r-again').onclick = () => { el.hidden = true; if (G.mode === 'solo') startSolo(G.soloPower, G.soloRules); else sendRoom({ t: 'rematch' }); };
  $('#r-board').onclick = () => { el.hidden = true; const b = document.createElement('button'); b.className = 'btn prime'; b.id = 'b-reopen'; b.textContent = 'Ver a proclamação'; b.style.cssText = 'position:absolute;left:50%;bottom:30px;transform:translateX(-50%);z-index:21'; b.onclick = () => { b.remove(); el.hidden = false; }; $('#s-game').appendChild(b); };
  $('#r-home').onclick = () => { el.hidden = true; leaveToTitle(); };
}
function confetti() {
  if (reduced) return;
  const c = document.createElement('canvas'); c.className = 'confetti'; c.width = 1920; c.height = 1080; stage.appendChild(c);
  const x = c.getContext('2d');
  const cols = ['#e2b955', '#a3231f', '#4b7a2c', '#2c5e9e', '#f6ead0'];
  const ps = Array.from({ length: 140 }, () => ({ x: 960 + (Math.random() - 0.5) * 400, y: 300, vx: (Math.random() - 0.5) * 16, vy: -Math.random() * 14 - 4, r: Math.random() * 6.28, vr: (Math.random() - 0.5) * 0.3, c: cols[(Math.random() * 5) | 0], w: 8 + Math.random() * 8 }));
  let t = 0;
  const loop = () => {
    x.clearRect(0, 0, 1920, 1080);
    for (const p of ps) { p.vy += 0.35; p.vx *= 0.99; p.x += p.vx; p.y += p.vy; p.r += p.vr; x.save(); x.translate(p.x, p.y); x.rotate(p.r); x.fillStyle = p.c; x.fillRect(-p.w / 2, -p.w / 4, p.w, p.w / 2); x.restore(); }
    if (++t < 200) requestAnimationFrame(loop); else c.remove();
  };
  loop();
}

// ================= SOLO =================
async function soloSetup() {
  const n = myName(); if (!n) return;
  const el = $('#result');
  const rules = { chainRoads: true, handSize: 3 };
  el.innerHTML = `<div class="proclaim parch" style="width:1080px"><div class="kicker">GOVERNAR SOZINHO</div><h2>Escolha teu selo</h2>
    <p class="verdict">Some o máximo de pontos de um único poder até o último terreno ser ocupado.</p>
    <div class="res-players" id="pick">${E.POWERS.map((p) => `<button class="res-p preset" data-p="${p}" style="padding:16px 10px">${SC.sealSVG(p, { size: 120 })}<h4 style="color:${ART.POWER_COLORS[p]}">${E.POWER_NAMES[p]}</h4><span>Recorde: ${localStorage.getItem(`reino.recorde.${p}`) ?? '—'}</span></button>`).join('')}</div>
    <div class="row" style="justify-content:center;gap:28px;margin-bottom:24px;font-size:20px">
      <label class="row"><input type="checkbox" id="so-chain" checked style="width:22px;height:22px;accent-color:var(--mil)"> Ruas em sequência</label>
      <label class="row"><input type="checkbox" id="so-hand4" style="width:22px;height:22px;accent-color:var(--mil)"> Mão de quatro peças</label>
      <label class="row"><input type="checkbox" id="so-prev" checked style="width:22px;height:22px;accent-color:var(--mil)"> Prévia das conexões</label></div>
    <div class="res-btns"><button class="btn prime big" id="so-rand">Deixar a sorte decidir</button><button class="btn ghost" id="so-back">Voltar</button></div></div>`;
  el.hidden = false; AU.sfx('unroll');
  const go = (p) => {
    rules.chainRoads = $('#so-chain').checked; rules.handSize = $('#so-hand4').checked ? 4 : 3;
    G.opts.preview = $('#so-prev').checked;
    AU.sfx('seal'); el.hidden = true; startSolo(p, rules);
  };
  $('#pick').onclick = (e) => { const b = e.target.closest('[data-p]'); if (b) go(b.dataset.p); };
  $('#so-rand').onclick = () => go(E.POWERS[Math.floor(Math.random() * 3)]);
  $('#so-back').onclick = () => { el.hidden = true; };
}
function startSolo(power, rules) {
  G.mode = 'solo'; G.soloPower = power; G.soloRules = rules; G.roomState = null; G.deadline = 0;
  G.opts.liveScore = true; G.opts.openObjectives = true;
  G.local = E.newGame({ players: [{ id: pid, name: myName() || 'Viajante' }], seed: (Math.random() * 2 ** 31) | 0, powers: [power], rules });
  G.view = null; G.wasMyTurn = false;
  $('#b-reopen')?.remove();
  show('s-game');
  applyView(E.viewFor(G.local, 0));
}
// ================= REINO DO DIA (carregado sob demanda) =================
// A tela vive fora do palco fixo, em dia.js, porque tem layout próprio para celular em pé.
const MESES = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
function paintDayEntry() {
  const key = E.dayKey(), [, m, d] = key.split('-').map(Number), mes = MESES[m - 1];
  let saved = null;
  try { saved = JSON.parse(localStorage.getItem(`reino.dia.${key}`)); } catch { /* sem registro */ }
  const st = saved?.result ? `Hoje: ${saved.result.total}, ${E.dayRank(saved.result.total)}` : saved?.moves?.length ? 'Teu reino de hoje está pela metade' : 'O mesmo reino para todos. Governe melhor que os parentes.';
  const cta = saved?.result ? 'Ver' : saved?.moves?.length ? 'Continuar' : 'Jogar';
  $$('.day-entry').forEach((b) => { b.innerHTML = `${SC.illuminatedLetter(mes[0].toUpperCase())}<span class="de-txt"><b>Reino do Dia</b><i>${d} de ${mes}</i><span>${st}</span></span><span class="de-go">${cta}</span>`; });
}
$$('.day-entry').forEach((b) => b.addEventListener('click', openDay));
async function openDay() {
  let m;
  try { m = await import('./dia.js'); } catch { toast('O escriba não achou o reino de hoje. Tente de novo.', true); if (!current) show('s-title'); return; }
  history.replaceState(null, '', '/?dia');
  show('s-dia');
  m.open({ makeBoardView, onLeave: () => { history.replaceState(null, '', '/'); show('s-title'); } });
}
function leaveToTitle() {
  if (roomWs) { if (roomWs.readyState === 1) roomWs.send(JSON.stringify({ t: 'leave' })); closeRoom(); }
  G.mode = null; G.view = null; $('#result').hidden = true; $('#b-reopen')?.remove(); $('.badge')?.remove();
  history.replaceState(null, '', '/');
  show('s-title');
}

// ================= SALA ONLINE =================
let roomWs = null, roomCode = null, roomRetry = 0, roomWanted = false, lastRoom = null;
function connectRoom(code) {
  const n = myName(); if (!n) return;
  roomCode = code; roomWanted = true;
  try { roomWs?.close(); } catch { /* */ }
  const ws = new WebSocket(`${location.protocol === 'https:' ? 'wss' : 'ws'}://${location.host}/ws/room/${code}?pid=${encodeURIComponent(pid)}&name=${encodeURIComponent(n)}`);
  roomWs = ws;
  ws.onopen = () => { roomRetry = 0; };
  ws.onmessage = (e) => { if (e.data === 'pong') return; let m; try { m = JSON.parse(e.data); } catch { return; } onRoomMsg(m); };
  ws.onclose = () => {
    if (roomWs !== ws) return;
    if (roomWanted) { toast('Conexão perdida. Reconectando ao salão…', true, 2000); setTimeout(() => roomWanted && connectRoom(roomCode), Math.min(8000, 800 * 2 ** roomRetry++)); }
  };
}
function closeRoom() { roomWanted = false; try { roomWs?.close(); } catch { /* */ } roomWs = null; lastRoom = null; }
function sendRoom(o) { if (roomWs?.readyState === 1) roomWs.send(JSON.stringify(o)); else toast('Sem conexão com o salão no momento.', true); }
setInterval(() => { if (roomWs?.readyState === 1) roomWs.send('ping'); }, 45000);

function onRoomMsg(m) {
  if (m.t === 'fatal') {
    roomWanted = false;
    const msgs = { removido: 'O anfitrião retirou você deste salão.', duplicado: 'Este salão foi aberto em outra aba.' };
    toast(m.msg || msgs[m.code] || 'Não foi possível entrar no salão.', true, 4500);
    if (current !== 's-title') { G.mode = null; G.view = null; $('#result').hidden = true; show('s-title'); }
    return;
  }
  if (m.t === 'error') return toast(m.msg, true);
  if (m.t === 'react') {
    if (current !== 's-game' || !G.roomState) return;
    const pi = G.roomState.seatOf.indexOf(m.seat);
    const row = $(`#g-players .pl[data-i="${pi}"]`); if (!row) return;
    const b = document.createElement('div'); b.className = 'bubble'; b.textContent = REACT[m.k]; row.appendChild(b); setTimeout(() => b.remove(), 2500);
    AU.sfx('paper'); return;
  }
  if (m.t !== 'state') return;
  const room = m.room;
  G.offset = room.serverNow - Date.now();
  history.replaceState(null, '', `/?sala=${room.code}`);
  roomCode = room.code;
  if (room.status === 'lobby') {
    if (current !== 's-room') { $('#result').hidden = true; $('#b-reopen')?.remove(); show('s-room'); }
    renderRoom(room);
  } else if (m.game) {
    G.mode = 'online';
    G.opts = { preview: room.config.preview, liveScore: room.config.liveScore, openObjectives: room.config.openObjectives };
    if (room.deadline !== G.deadline) { G.deadline = room.deadline; G.deadlineTotal = (room.config.turnTime || 1) * 1000; }
    if (current !== 's-game') { G.view = null; G.wasMyTurn = false; show('s-game'); }
    applyView(m.game, room);
  }
  lastRoom = room;
}

// ---- Tela da sala ----
const SEAT_POS = { 3: [[460, 175], [215, 600], [705, 600]], 2: [[200, 420], [720, 420]] };
function renderRoom(r) {
  const prev = lastRoom;
  $('#r-code').textContent = r.code;
  $('#r-door').innerHTML = SC.doorSVG(r.isPublic);
  $('#r-priv-title').textContent = r.isPublic ? 'Salão público' : 'Salão privado';
  $('#r-priv-desc').textContent = r.isPublic ? 'Aparece no quadro de salões abertos.' : 'Só entra quem tiver o código ou o convite.';
  $('#b-priv').textContent = r.isPublic ? 'Tornar privado' : 'Tornar público';
  $('#b-priv').hidden = !r.host; $('#b-recode').hidden = !r.host;
  const filled = r.seats.filter((s) => s.kind !== 'empty').length;
  $('#r-hint').innerHTML = r.host
    ? `<b>Você é o anfitrião.</b> Chame amigos pelo código <b>${r.code}</b> ou sente bots nas cadeiras vazias. ${filled < 2 ? 'São precisos ao menos dois poderes à mesa.' : 'Quando todos estiverem prontos, inicie o conselho.'}`
    : `<b>Bem-vindo ao conselho.</b> Marque <b>Estou pronto</b> quando quiser começar. O anfitrião inicia a partida e define as leis da mesa.`;
  // mesa e cadeiras
  const hall = $('#r-hall');
  const pos = SEAT_POS[r.seats.length] || SEAT_POS[3];
  hall.innerHTML = SC.tableSVG(r.seats.length) + r.seats.map((s, i) => {
    const [x, y] = pos[i];
    const you = i === r.you;
    const was = prev?.seats?.[i];
    const arrive = was && was.kind === 'empty' && s.kind !== 'empty';
    let plate;
    if (s.kind === 'empty') {
      plate = `<h4>Cadeira vazia</h4><div class="status">esperando alguém chegar</div>${r.host ? `<div class="row" style="justify-content:center"><select data-botlevel="${i}" aria-label="Nível do bot">${Object.entries(LEVELS).map(([k, L]) => `<option value="${k}" ${k === 'normal' ? 'selected' : ''}>${L.name}</option>`).join('')}</select><button class="btn small" data-addbot="${i}">Sentar bot</button></div>` : ''}`;
    } else if (s.kind === 'bot') {
      plate = `<h4>${esc(s.name)}</h4><div class="status">bot · ${LEVELS[s.level]?.desc ? LEVELS[s.level].name : ''}</div>${r.host ? `<div class="row" style="justify-content:center"><select data-setlevel="${i}" aria-label="Nível do bot">${Object.entries(LEVELS).map(([k, L]) => `<option value="${k}" ${k === s.level ? 'selected' : ''}>${L.name}</option>`).join('')}</select><button class="btn small ghost" data-remove="${i}">Retirar</button></div>` : `<div class="status" style="font-style:italic">${esc(LEVELS[s.level]?.desc || '')}</div>`}`;
    } else {
      plate = `${s.host ? `<svg class="crown" viewBox="0 0 60 40"><path d="M4 34L2 8l14 12L30 2l14 18L58 8l-2 26z" fill="#e2b955" stroke="#2a1708" stroke-width="2.5" stroke-linejoin="round"/></svg>` : ''}
        <h4>${esc(s.name)}${you ? ' <small style="font-size:16px;color:var(--ink-soft)">(você)</small>' : ''}</h4>
        <div class="status">${!s.connected ? 'ausente — guardando o lugar' : s.host ? 'anfitrião' : s.ready ? 'pronto para o conselho' : 'ainda se acomodando'}</div>
        ${r.host && !you ? `<button class="btn small ghost" data-remove="${i}">Retirar do salão</button>` : ''}
        ${(s.ready || s.host) && s.connected ? SC.stampSVG(s.host ? 'ANFITRIÃO' : 'PRONTO') : ''}`;
    }
    return `<div class="seat ${s.kind}${!s.connected ? ' away' : ''}${arrive ? ' arrive' : ''}" style="left:${x}px;top:${y}px">
      ${SC.throneSVG({ bot: s.kind === 'bot', empty: s.kind === 'empty', glow: you })}
      <div class="nameplate parch">${plate}</div></div>`;
  }).join('');
  if (prev && prev.seats) {
    const before = prev.seats.filter((s) => s.kind === 'human' && s.connected).length, now = r.seats.filter((s) => s.kind === 'human' && s.connected).length;
    if (now > before) AU.sfx('join'); else if (now < before) AU.sfx('leave');
    r.seats.forEach((s, i) => { if (s.ready && !prev.seats[i]?.ready && s.kind === 'human') AU.sfx('seal'); });
  }
  // botões
  const me_ = r.seats[r.you];
  $('#b-ready').hidden = r.host;
  $('#b-ready').textContent = me_?.ready ? 'Ainda não estou pronto' : 'Estou pronto';
  $('#b-start').hidden = !r.host;
  const others = r.seats.filter((s, i) => i !== r.you && s.kind === 'human' && !s.ready);
  $('#b-start').disabled = filled < 2 || others.length > 0;
  $('#b-start').title = filled < 2 ? 'São precisos ao menos dois poderes à mesa.' : others.length ? `Aguardando: ${others.map((s) => s.name).join(', ')}` : '';
  renderConfig(r);
}
$('#r-hall').addEventListener('click', (e) => {
  const a = e.target.closest('[data-addbot]'); if (a) { const i = +a.dataset.addbot; sendRoom({ t: 'addBot', seat: i, level: $(`[data-botlevel="${i}"]`)?.value || 'normal' }); return; }
  const rm = e.target.closest('[data-remove]'); if (rm) sendRoom({ t: 'removeSeat', seat: +rm.dataset.remove });
});
$('#r-hall').addEventListener('change', (e) => { const s = e.target.closest('[data-setlevel]'); if (s) sendRoom({ t: 'botLevel', seat: +s.dataset.setlevel, level: s.value }); });
$('#b-ready').addEventListener('click', () => sendRoom({ t: 'ready', v: !lastRoom?.seats[lastRoom.you]?.ready }));
$('#b-start').addEventListener('click', () => sendRoom({ t: 'start' }));
$('#b-priv').addEventListener('click', () => sendRoom({ t: 'privacy', v: !lastRoom?.isPublic }));
$('#b-recode').addEventListener('click', async () => { const ok = await ask('Gerar outro código?', 'O código atual deixa de funcionar. Quem já está sentado continua no salão.', [{ label: 'Manter', v: false }, { label: 'Gerar novo', v: true, cls: 'prime' }]); if (ok) sendRoom({ t: 'recode' }); });
$('#b-leave-room').addEventListener('click', () => leaveToTitle());
const copy = async (txt, msg) => { try { await navigator.clipboard.writeText(txt); toast(msg); AU.sfx('paper'); } catch { toast(txt); } };
$('#b-copy-code').addEventListener('click', () => copy(roomCode, `Código ${roomCode} copiado.`));
$('#b-copy-link').addEventListener('click', () => copy(`${location.origin}/?sala=${roomCode}`, 'Convite copiado. Envie a quem quiser no conselho.'));

function renderConfig(r) {
  const c = r.config, host = r.host;
  const presetOn = Object.entries(PRESETS).find(([, p]) => { const v = { ...defaults(), ...p.values, seats: c.seats }; return SETTINGS.every((s) => v[s.key] === c[s.key]); })?.[0];
  $('#r-presets').innerHTML = Object.entries(PRESETS).map(([k, p]) => `<button class="preset${presetOn === k ? ' on' : ''}" data-preset="${k}" ${host ? '' : 'disabled'}><b>${p.name}</b><span>${p.desc}</span></button>`).join('');
  const item = (s) => {
    const v = c[s.key];
    const ctl = s.type === 'bool'
      ? `<div class="seg"><button data-k="${s.key}" data-v="true" class="${v ? 'on' : ''}" ${host ? '' : 'disabled'}>Sim</button><button data-k="${s.key}" data-v="false" class="${!v ? 'on' : ''}" ${host ? '' : 'disabled'}>Não</button></div>`
      : `<div class="seg">${s.options.map((o) => `<button data-k="${s.key}" data-v="${o.v}" class="${o.v === v ? 'on' : ''}" ${host ? '' : 'disabled'}>${o.l}</button>`).join('')}</div>`;
    return `<div class="cfg-item"><div class="top"><label>${s.label}</label>${ctl}</div><p>${s.help}</p></div>`;
  };
  const groups = (list) => [...new Set(list.map((s) => s.group))].map((g) => `<div class="cfg-group"><h5>${g}</h5>${list.filter((s) => s.group === g).map(item).join('')}</div>`).join('');
  const open = $('#r-cfg details')?.open;
  $('#r-cfg').innerHTML = groups(SETTINGS.filter((s) => s.main)) +
    `<details class="adv"${open ? ' open' : ''}><summary>Leis avançadas</summary>${groups(SETTINGS.filter((s) => !s.main))}</details>` +
    (host ? '<button class="btn small ghost reset" data-preset="padrao">Restaurar padrão</button>' : '<p style="font-style:italic;color:var(--ink-soft);margin-top:12px">Só o anfitrião altera as leis da mesa.</p>');
}
$('#s-room').addEventListener('click', (e) => {
  const p = e.target.closest('[data-preset]'); if (p && !p.disabled) { sendRoom({ t: 'preset', key: p.dataset.preset }); return; }
  const b = e.target.closest('.seg button[data-k]'); if (!b || b.disabled) return;
  const s = SETTINGS.find((x) => x.key === b.dataset.k);
  const v = s.type === 'bool' ? b.dataset.v === 'true' : s.options.find((o) => String(o.v) === b.dataset.v).v;
  sendRoom({ t: 'config', key: s.key, value: v });
});

// ================= COMO JOGAR (carregado sob demanda) =================
async function openHowto() {
  const m = await import('./howto.js');
  m.open({ ART, SC, E, AU, LEVELS, SETTINGS, makeBoardView, toast });
}

// ================= INÍCIO =================
(function boot() {
  if (new URLSearchParams(location.search).has('dia')) { openDay(); return; }
  const veil = document.createElement('div'); veil.className = 'intro-veil';
  veil.innerHTML = SC.sealSVG(null, { size: 220 });
  stage.appendChild(veil); setTimeout(() => veil.remove(), 2400);
  show('s-title');
  const q = new URLSearchParams(location.search).get('sala');
  if (q && /^\d{4}$/.test(q)) {
    q.split('').forEach((c, i) => (boxes[i].value = c));
    if (nameIn.value.trim()) setTimeout(() => joinByCode(), 600);
    else { setTimeout(() => toast(`Escreva teu nome para entrar no salão ${q}.`), 900); nameIn.focus(); }
  } else if (!nameIn.value) setTimeout(() => nameIn.focus(), 400);
})();

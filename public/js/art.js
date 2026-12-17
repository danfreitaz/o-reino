// O Reino — arte em SVG: peças, terrenos, tabuleiro e emblemas.
// Direção: atlas iluminado. Fichas de marfim com borda de esmalte e desenhos em traço de gravura.
// Luz do alto à esquerda: faces da direita levam o tom médio, sombras caem para baixo e à direita.
import { CELLS, CELL_IDS, EDGES, SIDE_ANGLES, roadSides, isRoad, PIECES, NEIGHBORS } from './engine.js';

export const SQ3 = Math.sqrt(3);
export const INK = '#2b2118';
export const IVORY = '#f6ead0';
export const POWER_COLORS = { militar: '#9b2c22', economico: '#4f6b2a', social: '#2c4f80' };

// Paleta de cada ficha: traço (ink), sombra (mid), luz (pale) e esmalte da borda (band)
const PAL = {
  militar: { ink: '#4f1610', mid: '#c98a7c', pale: '#f7ebe4', band: '#9b2c22' },
  economico: { ink: '#2c3d14', mid: '#a9b77c', pale: '#f1f1e0', band: '#4f6b2a' },
  social: { ink: '#1a2f4d', mid: '#93a9ca', pale: '#ebeff5', band: '#2c4f80' },
  neutro: { ink: '#3a2a1a', mid: '#c8ac78', pale: '#f6eedc', band: '#8a6a35' },
};

export function hexPts(s, rot = 0) {
  const p = [];
  for (let i = 0; i < 6; i++) { const a = (Math.PI / 3) * i + rot; p.push(`${(s * Math.cos(a)).toFixed(2)},${(s * Math.sin(a)).toFixed(2)}`); }
  return p.join(' ');
}
export function cellXY(id, S) {
  const c = CELLS[id];
  return [1.5 * c.q * S, SQ3 * (c.r + c.q / 2) * S];
}
export function sideMid(d, S) {
  const a = (SIDE_ANGLES[d] * Math.PI) / 180;
  const k = (S * SQ3) / 2;
  return [k * Math.cos(a), k * Math.sin(a)];
}

// ---------- Defs globais ----------
export function defsMarkup() {
  return `
  <radialGradient id="g-face" cx=".3" cy=".25" r=".9">
    <stop offset="0" stop-color="#fffaf0"/><stop offset=".6" stop-color="#f4ead6"/><stop offset="1" stop-color="#e3d3b3"/>
  </radialGradient>
  <radialGradient id="g-face-road" cx=".3" cy=".25" r=".9">
    <stop offset="0" stop-color="#f8f0de"/><stop offset=".7" stop-color="#eadcbd"/><stop offset="1" stop-color="#d8c49c"/>
  </radialGradient>
  <linearGradient id="g-vellum" x1="0" y1="0" x2="1" y2="1">
    <stop offset="0" stop-color="#f8eed6"/><stop offset=".45" stop-color="#f2e5c4"/><stop offset="1" stop-color="#e3cf9c"/>
  </linearGradient>
  <radialGradient id="g-land" cx=".35" cy=".3" r=".9">
    <stop offset="0" stop-color="#f3e9d2"/><stop offset="1" stop-color="#e6d7b6"/>
  </radialGradient>
  <radialGradient id="g-mount" cx=".35" cy=".3" r=".9">
    <stop offset="0" stop-color="#dcd0b7"/><stop offset="1" stop-color="#c3b392"/>
  </radialGradient>
  <radialGradient id="g-sea" cx=".35" cy=".3" r=".9">
    <stop offset="0" stop-color="#b9cfca"/><stop offset="1" stop-color="#8fafad"/>
  </radialGradient>
  <radialGradient id="g-wax" cx=".35" cy=".3" r=".8">
    <stop offset="0" stop-color="#c4493b"/><stop offset=".65" stop-color="#8e2219"/><stop offset="1" stop-color="#4a0f0a"/>
  </radialGradient>
  <radialGradient id="g-gold" cx=".3" cy=".25" r=".9">
    <stop offset="0" stop-color="#f3dfa6"/><stop offset=".55" stop-color="#c9a45a"/><stop offset="1" stop-color="#8a6a32"/>
  </radialGradient>
  <filter id="f-soft" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="6"/></filter>
  <symbol id="i-gear" viewBox="-50 -50 100 100">${gearPath()}</symbol>
  `;
}

function gearPath() {
  let d = '';
  const n = 8;
  for (let i = 0; i < n * 2; i++) {
    const a = (Math.PI * i) / n;
    const r = i % 2 ? 30 : 38;
    d += `${i ? 'L' : 'M'}${(r * Math.cos(a - 0.14)).toFixed(1)} ${(r * Math.sin(a - 0.14)).toFixed(1)} L${(r * Math.cos(a + 0.14)).toFixed(1)} ${(r * Math.sin(a + 0.14)).toFixed(1)} `;
  }
  return `<path d="${d}Z" fill="#d9c08a"/><circle r="13" fill="#3a2a1a"/>`;
}

// ---------- Ícones das construções (caixa -40..40) ----------
const L = (P, w = 2.2) => `stroke="${P.ink}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round"`;
const D = (P, o = 0.5, w = 1.2) => `stroke="${P.ink}" stroke-width="${w}" stroke-linecap="round" fill="none" opacity="${o}"`;

// Muralha com ameias: corpo de x0 a x1, topo em yTop, base em yBot, n merlões de altura h
function battlement(x0, x1, yTop, yBot, n = 3, h = 5) {
  const w = (x1 - x0) / (n * 2 - 1);
  let d = `M${x0} ${yBot} L${x0} ${yTop - h} `;
  for (let i = 0; i < n * 2 - 1; i++) {
    const xb = x0 + (i + 1) * w;
    d += i % 2 === 0 ? `L${xb} ${yTop - h} L${xb} ${yTop} ` : `L${xb} ${yTop} L${xb} ${yTop - h} `;
  }
  return d + `L${x1} ${yBot} Z`;
}
const arch = (x, y, w, h) => `M${x - w} ${y} V${y - h + w} A${w} ${w} 0 0 1 ${x + w} ${y - h + w} V${y} Z`;
const ground = (P, w = 30) => `<path d="M${-w} 30 H${w}" ${L(P, 2)} opacity=".7"/>`;

export const ICONS = {
  castelo: (P) => `
    ${ground(P, 36)}
    <path d="${battlement(-10, 10, -20, 2, 3, 5)}" fill="${P.pale}" ${L(P)}/>
    <rect x="4" y="-20" width="6" height="22" fill="${P.mid}" opacity=".55"/>
    <path d="M0 -25 V-38" ${L(P, 1.8)}/><path d="M0 -38 L11 -35 L0 -32 Z" fill="${PAL.militar.band}" ${L(P, 1.4)}/>
    <path d="${arch(0, -9, 2.4, 7)}" fill="${P.ink}"/>
    <path d="${battlement(-31, -17, -10, 30, 2, 5)}" fill="${P.pale}" ${L(P)}/>
    <path d="${battlement(17, 31, -10, 30, 2, 5)}" fill="${P.pale}" ${L(P)}/>
    <rect x="-21.5" y="-10" width="4.5" height="40" fill="${P.mid}" opacity=".55"/>
    <rect x="26.5" y="-10" width="4.5" height="40" fill="${P.mid}" opacity=".55"/>
    <path d="${battlement(-17, 17, 4, 30, 4, 4)}" fill="${P.pale}" ${L(P)}/>
    <path d="${arch(0, 30, 6, 15)}" fill="${P.ink}"/>
    <path d="M-2 16 V30 M2 16 V30" ${D(P, 0.0)}/>
    <rect x="-25.5" y="-2" width="3" height="8" rx="1.5" fill="${P.ink}"/><rect x="22.5" y="-2" width="3" height="8" rx="1.5" fill="${P.ink}"/>
    <path d="M-31 12 H-17 M17 12 H31 M-17 16 H-7 M7 16 H17" ${D(P, 0.35)}/>`,

  quartel: (P) => {
    const sword = `
      <path d="M-3 -36 L0 -42 L3 -36 V10 H-3 Z" fill="${P.pale}" ${L(P, 2)}/>
      <path d="M0 -34 V7" ${D(P, 0.45)}/>
      <path d="M-11 10 H11 V14 H-11 Z" fill="${P.mid}" ${L(P, 2)}/>
      <rect x="-2" y="14" width="4" height="12" fill="${P.ink}"/>
      <circle cy="29" r="3.4" fill="${P.mid}" ${L(P, 1.8)}/>`;
    return `${ground(P, 26)}
      <g transform="rotate(-36)">${sword}</g><g transform="rotate(36)">${sword}</g>
      <path d="M-15 -8 H15 V4 C15 17 8 24 0 29 C-8 24 -15 17 -15 4 Z" fill="${P.pale}"/>
      <path d="M0 -8 H15 V4 C15 17 8 24 0 29 Z" fill="${P.mid}" opacity=".55"/>
      <path d="M-15 -8 H15 V4 C15 17 8 24 0 29 C-8 24 -15 17 -15 4 Z" fill="none" ${L(P)}/>
      <path d="M-9 13 L0 4 L9 13" fill="none" ${L(P, 3.4)}/>`;
  },

  torre: (P) => `
    ${ground(P, 22)}
    <path d="M-10 30 L-8 -12 H8 L10 30 Z" fill="${P.pale}" ${L(P)}/>
    <path d="M3.5 -12 H8 L10 30 H4.5 Z" fill="${P.mid}" opacity=".6"/>
    <path d="M-9 4 H9 M-9.5 17 H9.5" ${D(P, 0.35)}/>
    <path d="M-13 -12 H13 V-18 H-13 Z" fill="${P.pale}" ${L(P)}/>
    <path d="M-9 -12 v3 M-3 -12 v3 M3 -12 v3 M9 -12 v3" ${D(P, 0.6)}/>
    <path d="M-15 -18 L0 -37 L15 -18 Z" fill="${P.mid}" ${L(P)}/>
    <path d="M0 -37 L15 -18 H3 Z" fill="${P.ink}" opacity=".22"/>
    <path d="M0 -37 V-44" ${L(P, 1.6)}/><path d="M0 -44 L9 -41.5 L0 -39 Z" fill="${P.band}" ${L(P, 1.2)}/>
    <path d="${arch(0, -1, 2.4, 7)}" fill="${P.ink}"/>
    <path d="${arch(0, 30, 4, 10)}" fill="${P.ink}"/>`,

  casa: (P) => `
    ${ground(P, 28)}
    <rect x="9" y="-25" width="6" height="14" fill="${P.mid}" ${L(P, 2)}/>
    <rect x="-20" y="-2" width="40" height="32" fill="${P.pale}" ${L(P)}/>
    <path d="M-20 10 H20 M-20 -2 L-11 10 M20 -2 L11 10 M-11 10 V30 M11 10 V30" ${D(P, 0.6, 1.6)}/>
    <path d="M-26 0 L0 -24 L26 0 Z" fill="${P.mid}" ${L(P)}/>
    <path d="M0 -24 L26 0 H6 Z" fill="${P.ink}" opacity=".2"/>
    <path d="M-19 -5 L0 -22 M-12 -3 L4 -18" ${D(P, 0.25)}/>
    <path d="${arch(0, 30, 4.5, 12)}" fill="${P.ink}"/>
    <rect x="-17.5" y="14" width="6" height="6" fill="${P.ink}"/><rect x="11.5" y="14" width="6" height="6" fill="${P.ink}"/>`,

  praca: (P) => `
    <path d="M-24 17 V23 A24 7 0 0 0 24 23 V17" fill="${P.pale}" ${L(P)}/>
    <path d="M10 23.8 A24 7 0 0 0 24 23 V17 H10 Z" fill="${P.mid}" opacity=".45"/>
    <ellipse cy="17" rx="24" ry="7" fill="${P.pale}" ${L(P)}/>
    <ellipse cy="17" rx="18.5" ry="4.6" fill="${P.mid}"/>
    <rect x="-3" y="-8" width="6" height="25" fill="${P.pale}" ${L(P, 2)}/>
    <path d="M-13 -9 Q0 3 13 -9 Z" fill="${P.pale}" ${L(P, 2)}/>
    <ellipse cy="-9" rx="13" ry="3" fill="${P.pale}" ${L(P, 1.8)}/>
    <path d="M0 -12 V-17" ${L(P, 2)}/><circle cy="-19" r="2.6" fill="${P.pale}" ${L(P, 1.6)}/>
    <path d="M-3 -21 Q-12 -26 -15 -11 M3 -21 Q12 -26 15 -11 M-12 -7 Q-20 -1 -18 14 M12 -7 Q20 -1 18 14" fill="none" stroke="${P.band}" stroke-width="1.6" stroke-linecap="round" opacity=".8"/>`,

  taverna: (P) => `
    ${ground(P, 24)}
    <path d="M11 -4 C25 -4 25 20 11 20" fill="none" stroke="${P.ink}" stroke-width="8" stroke-linecap="round"/>
    <path d="M11 -4 C25 -4 25 20 11 20" fill="none" stroke="${P.mid}" stroke-width="3.6" stroke-linecap="round"/>
    <path d="M-17 -8 H13 L11.5 30 H-15.5 Z" fill="${P.pale}" ${L(P)}/>
    <path d="M5.5 -8 H13 L11.5 30 H5 Z" fill="${P.mid}" opacity=".55"/>
    <path d="M-9 -8 V30 M-1 -8 V30 M6 -8 V30" ${D(P, 0.3)}/>
    <path d="M-16.6 0 H12.7 M-15.8 22 H11.8" stroke="${P.ink}" stroke-width="3"/>
    <path d="M-19 -8 C-23 -16 -14 -22 -9 -18 C-6 -26 5 -25 6 -18 C12 -22 18 -14 15 -8 Z" fill="#fffdf6" ${L(P)}/>
    <circle cx="-6" cy="-13" r="1.6" ${D(P, 0.5, 1)}/><circle cx="5" cy="-14" r="1.2" ${D(P, 0.5, 1)}/>`,

  igreja: (P) => `
    ${ground(P, 32)}
    <rect x="-5" y="-23" width="10" height="16" fill="${P.pale}" ${L(P, 2)}/>
    <path d="${arch(0, -12, 2, 7)}" fill="${P.ink}"/>
    <path d="M-7 -23 L0 -38 L7 -23 Z" fill="${P.mid}" ${L(P, 2)}/>
    <path d="M0 -38 L7 -23 H1 Z" fill="${P.ink}" opacity=".22"/>
    <path d="M0 -38 V-47 M-3.6 -43.5 H3.6" ${L(P, 1.8)}/>
    <path d="M-29 30 V15 L-17 8 V30 Z" fill="${P.pale}" ${L(P, 2)}/>
    <path d="M29 30 V15 L17 8 V30 Z" fill="${P.mid}" ${L(P, 2)}/>
    <path d="M-17 30 V2 L0 -12 L17 2 V30 Z" fill="${P.pale}" ${L(P)}/>
    <path d="M0 -12 L17 2 V30 H10 V4 Z" fill="${P.mid}" opacity=".4"/>
    <circle cy="5" r="5" fill="${P.mid}" ${L(P, 1.8)}/>
    <path d="M0 0 V10 M-5 5 H5" ${D(P, 0.7, 1)}/>
    <path d="${arch(0, 30, 4.5, 12)}" fill="${P.ink}"/>
    <path d="${arch(-23, 25, 1.8, 7)}" fill="${P.ink}"/><path d="${arch(23, 25, 1.8, 7)}" fill="${P.ink}"/>`,

  mercado: (P) => {
    let aw = '';
    for (let i = 0; i < 6; i++) {
      const t0 = -27 + (i * 54) / 6, t1 = -27 + ((i + 1) * 54) / 6;
      const b0 = -31 + i * (62 / 6), b1 = -31 + (i + 1) * (62 / 6);
      aw += `<path d="M${t0.toFixed(1)} -22 L${t1.toFixed(1)} -22 L${b1.toFixed(1)} -10 Q${((b0 + b1) / 2).toFixed(1)} -4 ${b0.toFixed(1)} -10 Z" fill="${i % 2 ? P.pale : P.mid}" ${L(P, 1.4)}/>`;
    }
    return `${ground(P, 32)}
      <path d="M-25 -10 V30 M25 -10 V30" ${L(P, 3)}/>
      ${aw}
      <path d="M-28 -22 H28" ${L(P, 2.4)}/>
      <rect x="-28" y="12" width="56" height="18" fill="${P.pale}" ${L(P)}/>
      <rect x="14" y="12" width="14" height="18" fill="${P.mid}" opacity=".5"/>
      <path d="M-28 17 H28" ${D(P, 0.4)}/>
      <circle cx="-17" cy="8" r="4" fill="${P.mid}" ${L(P, 1.6)}/><circle cx="-9" cy="8" r="4" fill="${P.mid}" ${L(P, 1.6)}/><circle cx="-13" cy="1.5" r="4" fill="${P.mid}" ${L(P, 1.6)}/>
      <path d="M5 12 Q3 1 11 -1 Q19 1 17 12 Z" fill="${P.pale}" ${L(P, 1.8)}/>
      <path d="M8 2 Q11 -2 14 2" ${D(P, 0.7)}/>`;
  },

  fazenda: (P) => {
    let stalks = '', ears = '';
    for (let i = -3; i <= 3; i++) {
      const tx = i * 6.2, ty = -10 + Math.abs(i) * 2.6, bx = i * 1.5, bb = i * 4;
      stalks += `<path d="M${tx} ${ty} Q${(tx + bx) / 2} ${(ty + 6) / 2} ${bx} 6 L${bb} 30" ${D(P, 0.9, 1.6)}/>`;
      const ang = i * 9;
      ears += `<g transform="translate(${tx} ${ty - 7}) rotate(${ang})">
        <path d="M0 -9 C4 -5 4 5 0 8 C-4 5 -4 -5 0 -9 Z" fill="${P.pale}" ${L(P, 1.4)}/>
        <path d="M0 -6 V6 M-2.4 -2 L0 0 L2.4 -2 M-2.4 3 L0 5 L2.4 3" ${D(P, 0.55, 0.9)}/>
        <path d="M0 -9 V-14" ${D(P, 0.6, 1)}/></g>`;
    }
    return `${ground(P, 22)}${stalks}${ears}
      <path d="M-8 2.5 Q0 6.5 8 2.5 L8 9 Q0 13 -8 9 Z" fill="${P.mid}" ${L(P, 1.8)}/>`;
  },

  porto: (P) => {
    const parts = `<circle cy="-30" r="6"/><path d="M-14 -19 H14"/><path d="M0 -24 V27"/><path d="M-23 8 Q-21 27 0 27 Q21 27 23 8"/>`;
    return `
      <g fill="none" stroke="${P.ink}" stroke-width="8" stroke-linecap="round">${parts}</g>
      <g fill="none" stroke="${P.pale}" stroke-width="4" stroke-linecap="round">${parts}</g>
      <path d="M2 -16 V23 M2 25 Q18 24 21 10" fill="none" stroke="${P.mid}" stroke-width="2" stroke-linecap="round"/>
      <path d="M-28 13 L-23.5 1.5 L-17.5 11 Z" fill="${P.pale}" ${L(P, 2)}/>
      <path d="M28 13 L23.5 1.5 L17.5 11 Z" fill="${P.mid}" ${L(P, 2)}/>`;
  },

  rota: (P) => `
    ${ground(P, 28)}
    <path d="M-28 30 Q-6 14 2 -2 Q10 -16 28 -24" fill="none" stroke="${P.mid}" stroke-width="7" stroke-linecap="round"/>
    <rect x="-3" y="-30" width="5" height="60" fill="${P.pale}" ${L(P, 2)}/>
    <path d="M0 -26 H22 L27 -20 L22 -14 H0 Z" fill="${P.pale}" ${L(P, 2)}/>
    <path d="M0 -10 H-20 L-25 -4 L-20 2 H0 Z" fill="${P.mid}" ${L(P, 2)}/>`,
};

// Emblemas dos poderes: glifos de uma cor (caixa -50..50). c = cor do glifo, k = cor dos recortes
export const EMBLEMS = {
  militar: (c = IVORY, k = 'rgba(0,0,0,.35)') => `<g transform="rotate(-40)">
    <path d="M-5.5 -38 L0 -48 L5.5 -38 V12 H-5.5 Z" fill="${c}"/><path d="M0 -38 V8" stroke="${k}" stroke-width="2.4"/>
    <rect x="-19" y="12" width="38" height="7" rx="3.5" fill="${c}"/><rect x="-4" y="19" width="8" height="16" fill="${c}"/><circle cy="40" r="6" fill="${c}"/></g>`,
  economico: (c = IVORY, k = 'rgba(0,0,0,.35)') => `<circle r="36" fill="${c}"/><circle r="28" fill="none" stroke="${k}" stroke-width="3"/>
    <path d="M-15 9 L-17 -10 L-7 -2 L0 -15 L7 -2 L17 -10 L15 9 Z" fill="${k}"/><rect x="-15" y="12" width="30" height="4" rx="2" fill="${k}"/>`,
  social: (c = IVORY, k = 'rgba(0,0,0,.35)') => `<circle cy="-33" r="5" fill="none" stroke="${c}" stroke-width="4"/>
    <path d="M-25 18 C-25 -6 -16 -28 0 -28 C16 -28 25 -6 25 18 Z" fill="${c}"/><rect x="-32" y="17" width="64" height="8" rx="4" fill="${c}"/>
    <circle cy="34" r="6.5" fill="${c}"/><path d="M-15 4 H15" stroke="${k}" stroke-width="3"/>`,
};

export function emblem(power, size = 24, color) {
  return `<svg class="emb" viewBox="-50 -50 100 100" width="${size}" height="${size}" aria-hidden="true">${EMBLEMS[power](color)}</svg>`;
}

// ---------- Fichas ----------
function tokenBase(S, faceFill, band, ghost) {
  const f = hexPts(S * 0.94);
  return `${ghost ? '' : `<polygon points="${f}" fill="rgba(25,15,6,.32)" transform="translate(${(S * 0.04).toFixed(1)},${(S * 0.11).toFixed(1)})"/>`}
    <polygon points="${f}" fill="#a89070" transform="translate(0,${(S * 0.055).toFixed(1)})"/>
    <polygon points="${f}" fill="${faceFill}" stroke="rgba(60,40,20,.35)" stroke-width="1"/>
    <polygon points="${hexPts(S * 0.83)}" fill="none" stroke="${band}" stroke-width="${(S * 0.05).toFixed(1)}"/>
    <polygon points="${hexPts(S * 0.765)}" fill="none" stroke="${band}" stroke-width=".8" opacity=".45"/>
    <polyline points="${hexPts(S * 0.92).split(' ').slice(3, 6).join(' ')}" fill="none" stroke="#fff" stroke-width="1.3" opacity=".7"/>`;
}

function roadStroke(d, S) {
  const w = S * 0.26;
  return `<path d="${d}" fill="none" stroke="#a88b5c" stroke-width="${(w + 3).toFixed(1)}" stroke-linecap="butt" stroke-linejoin="round"/>
    <path d="${d}" fill="none" stroke="#dcc89c" stroke-width="${w.toFixed(1)}" stroke-linecap="butt" stroke-linejoin="round"/>
    <path d="${d}" fill="none" stroke="#a88b5c" stroke-width="1.1" stroke-dasharray="${(S * 0.06).toFixed(1)} ${(S * 0.08).toFixed(1)}" opacity=".7"/>`;
}

export function roadPaths(t, rot, S) {
  const sides = roadSides(t, rot);
  const k = S * 0.97;
  const mid = (d) => sideMid(d, k).map((v) => v.toFixed(1)).join(' ');
  if (t === 'caminho') return [`M${mid(sides[0])} L${mid(sides[1])}`];
  if (t === 'joelho') return [`M${mid(sides[0])} Q0 0 ${mid(sides[1])}`];
  return sides.map((d) => `M0 0 L${mid(d)}`);
}

const ICON_SCALE = (S) => ((S / 60) * 0.74).toFixed(3);

export function tileSVG(t, rot = 0, S = 60, { ghost = false } = {}) {
  if (isRoad(t)) {
    const paths = roadPaths(t, rot, S);
    const clipR = hexPts(S * 0.8);
    const hub = t === 'cruzamento' ? `<circle r="${(S * 0.2).toFixed(1)}" fill="#dcc89c" stroke="#a88b5c" stroke-width="1.5"/><circle r="${(S * 0.06).toFixed(1)}" fill="#a88b5c" opacity=".6"/>` : '';
    return `<g class="tile road">${tokenBase(S, 'url(#g-face-road)', PAL.neutro.band, ghost)}
      <g>${paths.map((d) => roadStroke(d, S)).join('')}${hub}</g>
      <polygon points="${clipR}" fill="none" stroke="#f8f0de" stroke-width="0" />
    </g>`;
  }
  const power = t === 'rota' ? null : PIECES[t].power;
  const P = PAL[power || 'neutro'];
  const icon = ICONS[t](t === 'castelo' ? PAL.neutro : P);
  const plaza = t === 'praca'
    ? roadPaths('praca', 0, S * 0.82).map((d) => `<path d="${d}" stroke="#d9c7a0" stroke-width="${(S * 0.16).toFixed(1)}"/>`).join('') +
      `<circle r="${(S * 0.44).toFixed(1)}" fill="#efe4cb" stroke="#c9b48a" stroke-width="1.4"/>`
    : '';
  const sc = t === 'praca' ? ICON_SCALE(S) * 0.78 : ICON_SCALE(S);
  return `<g class="tile ${power || 'neutro'}">${tokenBase(S, 'url(#g-face)', P.band, ghost)}
    ${plaza}
    <g transform="scale(${sc})${t === 'praca' ? ' translate(0,-2)' : ''}">${icon}</g>
  </g>`;
}

// ---------- Terrenos ----------
function mountainArt(S, seed) {
  const k = S / 62;
  const peaks = seed % 2 ? [[-14, 16, 26], [12, 20, 32]] : [[-20, 18, 22], [4, 14, 34], [24, 20, 20]];
  let g = '';
  for (const [x, base, h] of peaks) {
    const Lx = x - h * 0.78, R = x + h * 0.78, top = base - h;
    g += `<path d="M${Lx} ${base} L${x} ${top} L${R} ${base} Z" fill="#ede4d1"/>`;
    g += `<path d="M${x} ${top} L${R} ${base} L${x + 3} ${base} Q${x - 2} ${base - h * 0.5} ${x} ${top} Z" fill="#a8977a" opacity=".55"/>`;
    for (let j = 1; j <= 3; j++) g += `<path d="M${x + 4 + j * 3.5} ${base - 1} L${x + 1 + j * 2.4} ${base - h * 0.35}" stroke="#6b5a44" stroke-width=".7" opacity=".45"/>`;
    g += `<path d="M${Lx} ${base} L${x} ${top} L${R} ${base}" fill="none" stroke="#5e4e3a" stroke-width="1.6" stroke-linejoin="round"/>`;
  }
  return `<g transform="scale(${k.toFixed(3)})">${g}</g>`;
}
function seaArt(S, seed) {
  const k = S / 62;
  let g = '';
  const rows = [[-18, -18], [10, -6], [-10, 10], [16, 22]];
  rows.forEach(([x, y], i) => {
    if ((seed + i) % 4 === 3) return;
    g += `<path d="M${x - 11} ${y} q5.5 -4 11 0 q5.5 -4 11 0" fill="none" stroke="#f2f6f1" stroke-width="1.3" opacity=".85" stroke-linecap="round"/>`;
    g += `<path d="M${x - 9} ${y + 3} q5 -3 10 0" fill="none" stroke="#5f8486" stroke-width=".9" opacity=".6" stroke-linecap="round"/>`;
  });
  if (seed === 5) {
    g += `<g transform="translate(0,2)"><path d="M-13 6 H13 L9 12 H-9 Z" fill="#7d5a3a"/><path d="M0 6 V-15" stroke="#3a2a1a" stroke-width="1.4"/>
      <path d="M1 -14 Q11 -5 1 3 Z" fill="#f6eedc" stroke="#3a2a1a" stroke-width="1"/><path d="M0 -15 l5 1.6 l-5 1.6" fill="#9b2c22"/></g>`;
  }
  return `<g transform="scale(${k.toFixed(3)})">${g}</g>`;
}
function landArt(S, seed) {
  const k = S / 62;
  const tufts = [[-20, -18], [18, -10], [-8, 20], [22, 16], [-26, 4]];
  let g = '';
  tufts.forEach(([x, y], i) => {
    if ((seed * 3 + i) % 3 === 0) return;
    g += `<path d="M${x - 2.5} ${y} l1.5 -4 M${x} ${y} v-5 M${x + 2.5} ${y} l-1.5 -4" stroke="#a48a5c" stroke-width=".9" opacity=".4" stroke-linecap="round"/>`;
  });
  return `<g transform="scale(${k.toFixed(3)})">${g}</g>`;
}

export function terrainSVG(id, S) {
  const c = CELLS[id];
  const seed = Math.abs(c.q * 7 + c.r * 13) % 7;
  const pts = hexPts(S);
  const edge = `<polygon points="${pts}" fill="none" stroke="#9c8664" stroke-width="1" opacity=".7"/>`;
  if (c.kind === 'M') return `<g class="terrain mount"><polygon points="${pts}" fill="url(#g-mount)"/>${mountainArt(S, seed)}${edge}</g>`;
  if (c.kind === 'S') return `<g class="terrain sea"><polygon points="${pts}" fill="url(#g-sea)"/>${seaArt(S, seed)}${edge}</g>`;
  if (c.kind === 'R') {
    const out = c.q < 0 ? 3 : 1, inn = c.q < 0 ? 0 : 4;
    const [x1, y1] = sideMid(out, S), [x2, y2] = sideMid(inn, S * 0.92);
    const d = `M${x1.toFixed(1)} ${y1.toFixed(1)} Q${(x1 * 0.1).toFixed(1)} ${(-S * 0.2).toFixed(1)} ${x2.toFixed(1)} ${y2.toFixed(1)}`;
    return `<g class="terrain rota"><polygon points="${pts}" fill="url(#g-land)"/>
      <path d="${d}" fill="none" stroke="#c9ac6e" stroke-width="${(S * 0.2).toFixed(1)}" stroke-linecap="round" opacity=".55"/>
      <path d="${d}" fill="none" stroke="#8a6a35" stroke-width="1" stroke-dasharray="3 4" opacity=".8"/>
      <text class="rota-lbl" y="${(S * 0.5).toFixed(1)}" text-anchor="middle" font-size="${(S * 0.21).toFixed(1)}">ROTA</text>
      ${edge}</g>`;
  }
  return `<g class="terrain land"><polygon points="${pts}" fill="url(#g-land)"/>${landArt(S, seed)}<polygon class="land-edge" points="${hexPts(S * 0.9)}" fill="none" stroke="#b08a4a" stroke-opacity="0" stroke-width="1"/>${edge}</g>`;
}

// ---------- Mapa (prancha de atlas) ----------
export function mapBounds(S) {
  return { w: S * 11, h: SQ3 * S * 7 };
}

function compass(r) {
  let g = `<circle r="${r * 0.72}" fill="none" stroke="#6b5a44" stroke-width=".8" opacity=".7"/>`;
  for (let i = 0; i < 4; i++) {
    const a = (i * Math.PI) / 2 - Math.PI / 2, x = Math.cos(a) * r, y = Math.sin(a) * r;
    const px = Math.cos(a + Math.PI / 2) * r * 0.12, py = Math.sin(a + Math.PI / 2) * r * 0.12;
    g += `<path d="M${px.toFixed(1)} ${py.toFixed(1)} L${x.toFixed(1)} ${y.toFixed(1)} L0 0 Z" fill="${i === 0 ? '#9b2c22' : '#6b5a44'}"/>`;
    g += `<path d="M${(-px).toFixed(1)} ${(-py).toFixed(1)} L${x.toFixed(1)} ${y.toFixed(1)} L0 0 Z" fill="#f6eedc" stroke="#6b5a44" stroke-width=".7"/>`;
  }
  g += `<text y="${(-r * 1.18).toFixed(1)}" text-anchor="middle" class="map-ink map-n" font-size="${(r * 0.4).toFixed(1)}">N</text>`;
  return g;
}
function cornerOrn(x, y, sx, sy, s) {
  return `<g transform="translate(${x.toFixed(1)},${y.toFixed(1)}) scale(${sx * s},${sy * s})" fill="none" stroke="#8a6a35" stroke-width="1.2" opacity=".75">
    <path d="M0 18 V0 H18"/><path d="M5 22 Q5 5 22 5"/><circle cx="9" cy="9" r="2.2" fill="#9b2c22" stroke="none"/></g>`;
}

export function mapSVG(S, { decor = true, id = 'board' } = {}) {
  const { w, h } = mapBounds(S);
  const W = w + S * 2.2, H = h + S * 1.5;
  let terrain = '';
  for (const cid of CELL_IDS) {
    const [x, y] = cellXY(cid, S);
    terrain += `<g class="cell k-${CELLS[cid].kind}" data-cell="${cid}" transform="translate(${x.toFixed(1)},${y.toFixed(1)})">${terrainSVG(cid, S)}</g>`;
  }
  let edges = '';
  for (const e of EDGES) {
    const [ax, ay] = cellXY(e.a, S), [bx, by] = cellXY(e.b, S);
    edges += `<g class="edge" data-edge="${e.a} ${e.b}" transform="translate(${((ax + bx) / 2).toFixed(1)},${((ay + by) / 2).toFixed(1)})"><circle class="edge-ring" r="${(S * 0.085).toFixed(1)}"/></g>`;
  }
  const x0 = -W / 2, y0 = -H / 2, m = S * 0.28, m2 = S * 0.36;
  const frame = decor ? `
    <g class="parchment">
      <rect x="${x0 + 6}" y="${y0 + 12}" width="${W - 12}" height="${H - 12}" rx="6" fill="rgba(0,0,0,.45)" filter="url(#f-soft)"/>
      <rect x="${x0}" y="${y0}" width="${W}" height="${H}" rx="5" fill="url(#g-vellum)"/>
      <rect x="${x0 + m}" y="${y0 + m}" width="${W - 2 * m}" height="${H - 2 * m}" fill="none" stroke="#8a6a35" stroke-width="1.4" opacity=".8"/>
      <rect x="${x0 + m2}" y="${y0 + m2}" width="${W - 2 * m2}" height="${H - 2 * m2}" fill="none" stroke="#8a6a35" stroke-width=".6" opacity=".6"/>
      ${cornerOrn(x0 + m2 + 4, y0 + m2 + 4, 1, 1, S / 60)}${cornerOrn(-x0 - m2 - 4, y0 + m2 + 4, -1, 1, S / 60)}
      ${cornerOrn(x0 + m2 + 4, -y0 - m2 - 4, 1, -1, S / 60)}${cornerOrn(-x0 - m2 - 4, -y0 - m2 - 4, -1, -1, S / 60)}
    </g>
    <g class="map-deco">
      <g transform="translate(${(-S * 4.75).toFixed(0)},${(S * 4.9).toFixed(0)})">${compass(S * 0.62)}</g>
      <text class="map-ink map-title" x="${(-S * 4.75).toFixed(0)}" y="${(-S * 5.05).toFixed(0)}" text-anchor="middle" font-size="${(S * 0.25).toFixed(1)}">MAPA DO REINO</text>
      <path d="M${(-S * 5.7).toFixed(0)} ${(-S * 4.85).toFixed(0)} H${(-S * 3.8).toFixed(0)}" stroke="#8a6a35" stroke-width="1" opacity=".7"/>
      <text class="map-ink map-label" x="${(S * 4.75).toFixed(0)}" y="${(-S * 5.05).toFixed(0)}" text-anchor="middle" font-size="${(S * 0.3).toFixed(1)}">Serra Velha</text>
      <text class="map-ink map-label" x="${(S * 4.75).toFixed(0)}" y="${(S * 5.0).toFixed(0)}" text-anchor="middle" font-size="${(S * 0.3).toFixed(1)}">Mar das Brumas</text>
      <text class="map-ink map-small" x="${(S * 4.75).toFixed(0)}" y="${(S * 5.42).toFixed(0)}" text-anchor="middle" font-size="${(S * 0.2).toFixed(1)}">ANNO DOMINI MCCCXII</text>
    </g>` : '';
  return `<svg id="${id}" class="map" viewBox="${x0.toFixed(0)} ${y0.toFixed(0)} ${W.toFixed(0)} ${H.toFixed(0)}" xmlns="http://www.w3.org/2000/svg">
    ${frame}
    <g class="board-shadow"><polygon points="${hexPts(S * 6.1, Math.PI / 6)}" fill="rgba(60,40,15,.16)" filter="url(#f-soft)" transform="translate(4,8)"/></g>
    <g class="terrain-layer">${terrain}</g>
    <g class="edge-layer">${edges}</g>
    <g class="link-layer"></g>
    <g class="piece-layer"></g>
    <g class="complex-layer"></g>
    <g class="fx-layer"></g>
    <g class="hit-layer">${CELL_IDS.map((cid) => { const [x, y] = cellXY(cid, S); return `<polygon class="hit" data-cell="${cid}" points="${hexPts(S * 0.98)}" transform="translate(${x.toFixed(1)},${y.toFixed(1)})"/>`; }).join('')}</g>
  </svg>`;
}

// Peça "solta" (mão, tutorial): SVG independente
export function tileIcon(t, rot = 0, size = 96) {
  return `<svg class="tile-svg" viewBox="-54 -54 108 112" width="${size}" height="${size}" aria-hidden="true">${tileSVG(t, rot, 50)}</svg>`;
}

export const NEIGH = NEIGHBORS;

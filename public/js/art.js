// O Reino — arte em SVG: peças, terrenos, tabuleiro e emblemas.
// Luz de vela vem do alto à esquerda: sombras para baixo e à direita, brilhos no canto superior esquerdo.
import { CELLS, CELL_IDS, EDGES, SIDE_ANGLES, roadSides, isRoad, PIECES, NEIGHBORS } from './engine.js';

export const SQ3 = Math.sqrt(3);
export const INK = '#2a1708';
export const IVORY = '#f6ead0';
export const POWER_COLORS = { militar: '#a3231f', economico: '#4b7a2c', social: '#2c5e9e' };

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
  <linearGradient id="g-gold" x1="0" y1="0" x2="1" y2="1">
    <stop offset="0" stop-color="#fff1b8"/><stop offset=".25" stop-color="#e2b955"/>
    <stop offset=".55" stop-color="#a77a26"/><stop offset=".8" stop-color="#d9ac48"/><stop offset="1" stop-color="#6d4c16"/>
  </linearGradient>
  <linearGradient id="g-bronze" x1="0" y1="0" x2="1" y2="1">
    <stop offset="0" stop-color="#e6cf98"/><stop offset=".5" stop-color="#9b7a45"/><stop offset="1" stop-color="#5a4020"/>
  </linearGradient>
  <radialGradient id="g-militar" cx=".35" cy=".3" r=".85">
    <stop offset="0" stop-color="#d0453a"/><stop offset=".55" stop-color="#9c1f1b"/><stop offset="1" stop-color="#4d0b0a"/>
  </radialGradient>
  <radialGradient id="g-economico" cx=".35" cy=".3" r=".85">
    <stop offset="0" stop-color="#7fae4f"/><stop offset=".55" stop-color="#4a7a2b"/><stop offset="1" stop-color="#203a12"/>
  </radialGradient>
  <radialGradient id="g-social" cx=".35" cy=".3" r=".85">
    <stop offset="0" stop-color="#5c93d6"/><stop offset=".55" stop-color="#2b5c9c"/><stop offset="1" stop-color="#112b4f"/>
  </radialGradient>
  <radialGradient id="g-road" cx=".35" cy=".3" r=".9">
    <stop offset="0" stop-color="#efe5bf"/><stop offset=".6" stop-color="#d6c68f"/><stop offset="1" stop-color="#a89562"/>
  </radialGradient>
  <radialGradient id="g-land" cx=".35" cy=".3" r=".9">
    <stop offset="0" stop-color="#f6e9c4"/><stop offset="1" stop-color="#dcc690"/>
  </radialGradient>
  <radialGradient id="g-mount" cx=".35" cy=".3" r=".9">
    <stop offset="0" stop-color="#b59b6c"/><stop offset="1" stop-color="#7c6040"/>
  </radialGradient>
  <radialGradient id="g-sea" cx=".35" cy=".3" r=".9">
    <stop offset="0" stop-color="#8db3b8"/><stop offset=".6" stop-color="#5d8d99"/><stop offset="1" stop-color="#3b6573"/>
  </radialGradient>
  <radialGradient id="g-parch" cx=".4" cy=".35" r=".8">
    <stop offset="0" stop-color="#f3e4bd"/><stop offset=".7" stop-color="#e2cb93"/><stop offset="1" stop-color="#b8935a"/>
  </radialGradient>
  <radialGradient id="g-wax" cx=".35" cy=".3" r=".8">
    <stop offset="0" stop-color="#e05a4a"/><stop offset=".6" stop-color="#9e1c17"/><stop offset="1" stop-color="#5a0a08"/>
  </radialGradient>
  <filter id="f-paper" x="0" y="0" width="100%" height="100%">
    <feTurbulence type="fractalNoise" baseFrequency=".8" numOctaves="3" seed="7" result="n"/>
    <feColorMatrix in="n" type="matrix" values="0 0 0 0 .35  0 0 0 0 .25  0 0 0 0 .12  0 0 0 -1.2 .75"/>
    <feComposite in2="SourceGraphic" operator="in"/>
  </filter>
  <filter id="f-blot" x="-5%" y="-5%" width="110%" height="110%">
    <feTurbulence type="fractalNoise" baseFrequency=".035" numOctaves="2" seed="3" result="n"/>
    <feColorMatrix in="n" type="matrix" values="0 0 0 0 .45  0 0 0 0 .3  0 0 0 0 .12  0 0 0 1.6 -.55"/>
    <feComposite in2="SourceGraphic" operator="in"/>
  </filter>
  <filter id="f-rough" x="-5%" y="-5%" width="110%" height="110%">
    <feTurbulence type="fractalNoise" baseFrequency=".04" numOctaves="3" seed="11" result="t"/>
    <feDisplacementMap in="SourceGraphic" in2="t" scale="14"/>
  </filter>
  <filter id="f-soft" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="6"/></filter>
  <pattern id="p-hatch" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(35)">
    <line x1="0" y1="0" x2="0" y2="6" stroke="${INK}" stroke-width=".7" opacity=".35"/>
  </pattern>
  <pattern id="p-field" width="9" height="9" patternUnits="userSpaceOnUse" patternTransform="rotate(-20)">
    <path d="M0 4.5 Q2.2 3 4.5 4.5 T9 4.5" fill="none" stroke="#8a6a35" stroke-width=".6" opacity=".35"/>
  </pattern>
  <symbol id="i-gear" viewBox="-50 -50 100 100">${gearPath()}</symbol>
  `;
}

function gearPath() {
  let d = '';
  const n = 10;
  for (let i = 0; i < n * 2; i++) {
    const a = (Math.PI * i) / n;
    const r = i % 2 ? 30 : 40;
    d += `${i ? 'L' : 'M'}${(r * Math.cos(a - 0.12)).toFixed(1)} ${(r * Math.sin(a - 0.12)).toFixed(1)} L${(r * Math.cos(a + 0.12)).toFixed(1)} ${(r * Math.sin(a + 0.12)).toFixed(1)} `;
  }
  return `<path d="${d}Z" fill="${IVORY}" stroke="${INK}" stroke-width="4"/><circle r="12" fill="${INK}"/>`;
}

// ---------- Ícones das construções (caixa -50..50) ----------
const st = `stroke="${INK}" stroke-width="2.6" stroke-linejoin="round" stroke-linecap="round"`;
const thin = `stroke="${INK}" stroke-width="1.5" stroke-linecap="round" fill="none"`;

function crenel(x0, x1, y, h = 6, n = 3) {
  // topo ameado de x0 a x1 na altura y
  const w = (x1 - x0) / (n * 2 - 1);
  let d = `L${x0} ${y - h} `;
  for (let i = 0; i < n * 2 - 1; i++) {
    const xa = x0 + i * w, xb = xa + w;
    d += i % 2 === 0 ? `L${xb} ${y - h} L${xb} ${y} ` : `L${xb} ${y} L${xb} ${y - h} `;
  }
  return d;
}
function tower(x0, x1, top, bottom, n = 3) {
  return `M${x0} ${bottom} ${crenel(x0, x1, top, 6, n)}L${x1} ${bottom} Z`;
}

export const ICONS = {
  castelo: () => `
    <path d="M-46 40 Q-20 22 0 26 Q24 20 46 40 Z" fill="#c9b98f" ${st}/>
    <path d="M-34 30 L-34 -6 L34 -6 L34 30 Z" fill="${IVORY}" ${st}/>
    <path d="${tower(-42, -22, -18, 30)}" fill="${IVORY}" ${st}/>
    <path d="${tower(22, 42, -18, 30)}" fill="${IVORY}" ${st}/>
    <path d="${tower(-14, 14, -36, 30)}" fill="${IVORY}" ${st}/>
    <path d="M-7 30 L-7 14 Q0 5 7 14 L7 30 Z" fill="${INK}"/>
    <path d="M-3 -24 L3 -24 L3 -16 L-3 -16Z M-35 -8 h6 v6 h-6z M29 -8 h6 v6 h-6z" fill="${INK}"/>
    <path d="M0 -42 L0 -52 L10 -48 L0 -45" fill="#c8302a" ${st} stroke-width="1.6"/>
    <path d="M-34 6 H34 M-42 4 H-22 M22 4 H42" ${thin} opacity=".5"/>`,
  quartel: () => {
    const sword = `
      <path d="M-5 -36 L0 -46 L5 -36 L5 14 L-5 14 Z" fill="#e9e3d2" ${st}/>
      <path d="M0 -38 L0 10" ${thin} opacity=".6"/>
      <path d="M-18 14 Q-20 18 -16 20 L16 20 Q20 18 18 14 Z" fill="#d9a63c" ${st}/>
      <rect x="-3.5" y="20" width="7" height="16" fill="#6b3a1c" ${st}/>
      <circle cx="0" cy="40" r="5" fill="#d9a63c" ${st}/>`;
    return `<g transform="rotate(-38)">${sword}</g><g transform="rotate(38)">${sword}</g>
      <path d="M-14 -6 Q0 -12 14 -6 L12 14 Q0 26 -12 14 Z" fill="#8f1d18" ${st}/>
      <path d="M0 -6 L0 18 M-9 4 L9 4" stroke="${IVORY}" stroke-width="2.4" fill="none"/>`;
  },
  torre: () => `
    <path d="M-15 40 L-12 -16 L12 -16 L15 40 Z" fill="${IVORY}" ${st}/>
    <path d="M-20 -14 ${crenel(-20, 20, -30, 7, 3)}L20 -14 Z" fill="${IVORY}" ${st}/>
    <path d="M-6 40 L-6 28 Q0 20 6 28 L6 40Z" fill="${INK}"/>
    <path d="M-4 6 L-4 -4 Q0 -9 4 -4 L4 6 Z" fill="${INK}"/>
    <path d="M-13 14 H13 M-14 26 H14 M-12 -2 H-6 M6 -2 H12 M-2 14 v12" ${thin} opacity=".45"/>
    <path d="M0 -30 L0 -44 L11 -40 L0 -36" fill="#c8302a" ${st} stroke-width="1.6"/>`,
  casa: () => `
    <rect x="-8" y="-38" width="8" height="16" fill="#9a5a3a" ${st}/>
    <path d="M-28 -2 L-28 34 L28 34 L28 -2 Z" fill="${IVORY}" ${st}/>
    <path d="M-38 0 L0 -34 L38 0 Z" fill="#a5412e" ${st}/>
    <path d="M-30 -6 L0 -30 L30 -6" ${thin} opacity=".4"/>
    <path d="M-28 12 H28 M-28 -2 L-12 12 M28 -2 L12 12 M-12 12 L-12 34 M12 12 L12 34" stroke="#5a3218" stroke-width="2.4" fill="none"/>
    <path d="M-5 34 L-5 20 Q0 15 5 20 L5 34 Z" fill="${INK}"/>
    <rect x="-24" y="16" width="9" height="9" fill="#3b2a18"/><rect x="15" y="16" width="9" height="9" fill="#3b2a18"/>
    <path d="M-19.5 16 v9 M-24 20.5 h9 M19.5 16 v9 M15 20.5 h9" stroke="#e8c56a" stroke-width="1.2"/>`,
  praca: () => `
    <ellipse cx="0" cy="22" rx="32" ry="11" fill="#b8b2a0" ${st}/>
    <ellipse cx="0" cy="19" rx="25" ry="7" fill="#6aa0c8" ${thin} stroke-width="1.2"/>
    <rect x="-4" y="-10" width="8" height="28" fill="${IVORY}" ${st}/>
    <ellipse cx="0" cy="-10" rx="15" ry="5" fill="${IVORY}" ${st}/>
    <path d="M0 -16 L0 -28" stroke="${INK}" stroke-width="3"/><circle cx="0" cy="-30" r="4" fill="${IVORY}" ${st}/>
    <path d="M-13 -9 Q-22 0 -20 16 M13 -9 Q22 0 20 16 M-6 -28 Q-14 -24 -14 -12 M6 -28 Q14 -24 14 -12" stroke="#bfe3f5" stroke-width="2" fill="none" stroke-linecap="round"/>`,
  taverna: () => `
    <path d="M14 -6 Q34 -6 32 12 Q30 28 12 26" fill="none" stroke="${INK}" stroke-width="9" stroke-linecap="round"/>
    <path d="M14 -6 Q34 -6 32 12 Q30 28 12 26" fill="none" stroke="#c99b52" stroke-width="4.5" stroke-linecap="round"/>
    <path d="M-24 -18 L16 -18 L14 36 Q-5 40 -22 36 Z" fill="#c99b52" ${st}/>
    <path d="M-24 -4 L16 -4 M-23 22 L15 22" stroke="#6b4420" stroke-width="3"/>
    <path d="M-12 -14 L-12 32 M-2 -14 L-2 34 M8 -14 L8 32" ${thin} opacity=".35"/>
    <path d="M-28 -18 Q-30 -34 -16 -32 Q-12 -44 0 -38 Q10 -46 16 -34 Q26 -34 20 -18 Z" fill="#fbf4e2" ${st}/>
    <circle cx="-6" cy="-26" r="2.4" fill="none" stroke="${INK}" stroke-width="1"/><circle cx="8" cy="-28" r="1.8" fill="none" stroke="${INK}" stroke-width="1"/>`,
  igreja: () => `
    <path d="M-34 38 L-34 2 L-20 -10 L-6 2 L-6 38 Z" fill="${IVORY}" ${st}/>
    <path d="M6 38 L6 2 L20 -10 L34 2 L34 38 Z" fill="${IVORY}" ${st}/>
    <path d="M-30 4 L-30 -14 L-20 -40 L-10 -14 L-10 4 Z" fill="#7d93b5" ${st}/>
    <path d="M10 4 L10 -14 L20 -40 L30 -14 L30 4 Z" fill="#7d93b5" ${st}/>
    <path d="M-10 38 L-10 -2 L0 -16 L10 -2 L10 38 Z" fill="${IVORY}" ${st}/>
    <circle cx="0" cy="6" r="6" fill="#c7a33f" ${st} stroke-width="1.6"/>
    <path d="M0 0 v12 M-6 6 h12 M-4 2 L4 10 M4 2 L-4 10" stroke="${INK}" stroke-width=".9"/>
    <path d="M-5 38 L-5 24 Q0 18 5 24 L5 38Z" fill="${INK}"/>
    <path d="M-20 -40 v-8 M-24 -45 h8 M20 -40 v-8 M16 -45 h8" stroke="${INK}" stroke-width="2.4"/>
    <path d="M-24 16 v10 M-16 16 v10 M16 16 v10 M24 16 v10" stroke="${INK}" stroke-width="3.2" stroke-linecap="round"/>`,
  mercado: () => {
    let stripes = '';
    for (let i = 0; i < 6; i++) {
      const x = -36 + i * 12;
      stripes += `<path d="M${x} -14 L${x + 6} -34 L${x + 12} -34 L${x + 12} -14 Q${x + 6} -6 ${x} -14 Z" fill="${i % 2 ? '#f1e3bd' : '#3f7a2c'}" ${st} stroke-width="1.8"/>`;
    }
    return `
    <path d="M-32 -14 L-32 30 M32 -14 L32 30" stroke="#6b4420" stroke-width="5"/>
    ${stripes}
    <rect x="-36" y="14" width="72" height="18" fill="#8a5a2c" ${st}/>
    <path d="M-36 22 H36" ${thin} opacity=".5"/>
    <g fill="#e0b245" ${st} stroke-width="1.6">
      <ellipse cx="-14" cy="12" rx="10" ry="3.6"/><ellipse cx="-14" cy="7" rx="10" ry="3.6"/><ellipse cx="-14" cy="2" rx="10" ry="3.6"/>
      <ellipse cx="8" cy="12" rx="10" ry="3.6"/><ellipse cx="8" cy="7" rx="10" ry="3.6"/>
    </g>
    <path d="M18 14 Q16 0 24 -2 Q32 0 30 14 Z" fill="#c9a66b" ${st} stroke-width="1.8"/>
    <path d="M21 0 Q24 -6 27 0" ${thin}/>`;
  },
  fazenda: () => {
    const stalk = (x, lean) => {
      let g = `<path d="M${x} 30 Q${x + lean * 0.4} 0 ${x + lean} -26" stroke="#7a5a20" stroke-width="2.6" fill="none"/>`;
      for (let i = 0; i < 5; i++) {
        const y = -24 + i * 7, cx = x + lean * (1 - i * 0.12);
        g += `<ellipse cx="${cx - 4}" cy="${y}" rx="3" ry="6" transform="rotate(-25 ${cx - 4} ${y})" fill="#e7c24e" ${st} stroke-width="1.3"/>`;
        g += `<ellipse cx="${cx + 4}" cy="${y}" rx="3" ry="6" transform="rotate(25 ${cx + 4} ${y})" fill="#e7c24e" ${st} stroke-width="1.3"/>`;
      }
      return g + `<ellipse cx="${x + lean}" cy="-30" rx="2.6" ry="5.5" fill="#e7c24e" ${st} stroke-width="1.3"/>`;
    };
    return `
    <path d="M-44 40 L-34 22 L34 22 L44 40 Z" fill="#8a6230" ${st}/>
    <path d="M-36 28 H36 M-40 34 H40 M-20 22 L-26 40 M0 22 V40 M20 22 L26 40" ${thin} opacity=".5"/>
    ${stalk(-20, -6)}${stalk(0, 0)}${stalk(20, 6)}
    <path d="M-26 6 Q0 12 26 6" stroke="#a5412e" stroke-width="4" fill="none"/>`;
  },
  porto: () => `
    <circle cx="0" cy="-34" r="8" fill="none" stroke="${INK}" stroke-width="7"/>
    <circle cx="0" cy="-34" r="8" fill="none" stroke="${IVORY}" stroke-width="3.4"/>
    <path d="M-22 -20 H22" stroke="${INK}" stroke-width="9" stroke-linecap="round"/>
    <path d="M-22 -20 H22" stroke="${IVORY}" stroke-width="5" stroke-linecap="round"/>
    <path d="M0 -26 V32" stroke="${INK}" stroke-width="11" stroke-linecap="round"/>
    <path d="M0 -26 V32" stroke="${IVORY}" stroke-width="6.5" stroke-linecap="round"/>
    <path d="M-34 6 Q-30 34 0 36 Q30 34 34 6" fill="none" stroke="${INK}" stroke-width="10" stroke-linecap="round"/>
    <path d="M-34 6 Q-30 34 0 36 Q30 34 34 6" fill="none" stroke="${IVORY}" stroke-width="5.5" stroke-linecap="round"/>
    <path d="M-40 14 L-34 0 L-26 12 Z M40 14 L34 0 L26 12 Z" fill="${IVORY}" ${st}/>
    <path d="M-8 -30 Q-22 -6 -10 8 Q2 18 6 4" fill="none" stroke="#b08a4a" stroke-width="2.2"/>`,
  rota: () => `
    <path d="M-30 30 Q-10 10 0 0 Q12 -14 30 -30" fill="none" stroke="#a88a55" stroke-width="10" stroke-linecap="round"/>
    <rect x="-4" y="-34" width="6" height="56" fill="#7a4e26" ${st}/>
    <path d="M-2 -30 L26 -30 L32 -24 L26 -18 L-2 -18 Z" fill="${IVORY}" ${st}/>`,
};

// Emblemas dos poderes (caixa -50..50)
export const EMBLEMS = {
  militar: (c = IVORY) => `<g transform="rotate(-35)"><path d="M-5 -38 L0 -48 L5 -38 L5 16 L-5 16Z" fill="${c}" ${st}/><path d="M-18 16 L18 16 L18 23 L-18 23Z" fill="${c}" ${st}/><rect x="-3.5" y="23" width="7" height="14" fill="${c}" ${st}/><circle cy="41" r="5" fill="${c}" ${st}/></g>`,
  economico: (c = IVORY) => `<circle r="34" fill="${c}" ${st} stroke-width="3"/><circle r="26" fill="none" ${thin} stroke-width="2"/><path d="M-14 8 L-14 -6 L-7 2 L0 -12 L7 2 L14 -6 L14 8 Z" fill="${INK}"/><path d="M-14 14 H14" stroke="${INK}" stroke-width="3"/>`,
  social: (c = IVORY) => `<path d="M-26 22 Q-24 -2 -18 -12 Q-12 -30 0 -30 Q12 -30 18 -12 Q24 -2 26 22 Z" fill="${c}" ${st} stroke-width="3"/><path d="M-32 22 H32" stroke="${INK}" stroke-width="5" stroke-linecap="round"/><circle cy="30" r="6" fill="${c}" ${st}/><path d="M0 -30 v-10" stroke="${INK}" stroke-width="4"/><path d="M-12 -8 Q0 -14 12 -8" ${thin}/>`,
};

export function emblem(power, size = 24, color) {
  return `<svg class="emb" viewBox="-50 -50 100 100" width="${size}" height="${size}" aria-hidden="true">${EMBLEMS[power](color)}</svg>`;
}

// ---------- Peças ----------
const RIM_SHADOW = (S) => `<polygon points="${hexPts(S * 0.97)}" fill="rgba(25,12,2,.5)" transform="translate(${S * 0.05},${S * 0.08})"/>`;

function roadStroke(d, S) {
  const w = S * 0.36;
  return `<path d="${d}" fill="none" stroke="#6e5631" stroke-width="${w + 4}" stroke-linecap="butt" stroke-linejoin="round"/>
    <path d="${d}" fill="none" stroke="#c7b083" stroke-width="${w}" stroke-linecap="butt" stroke-linejoin="round"/>
    <path d="${d}" fill="none" stroke="#9c845a" stroke-width="${w * 0.75}" stroke-dasharray="${S * 0.09} ${S * 0.07}" opacity=".55"/>
    <path d="${d}" fill="none" stroke="#efe0b5" stroke-width="${w * 0.18}" opacity=".5" transform="translate(-1,-1)"/>`;
}

export function roadPaths(t, rot, S) {
  const sides = roadSides(t, rot);
  const k = S * 0.92;
  const mid = (d) => sideMid(d, k).map((v) => v.toFixed(1)).join(' ');
  if (t === 'caminho') return [`M${mid(sides[0])} L${mid(sides[1])}`];
  if (t === 'joelho') return [`M${mid(sides[0])} Q0 0 ${mid(sides[1])}`];
  // cruzamento e praça: raios até o centro
  return sides.map((d) => `M0 0 L${mid(d)}`);
}

export function tileSVG(t, rot = 0, S = 60, { ghost = false } = {}) {
  const icon = ICONS[t];
  const scale = (S / 62).toFixed(3);
  if (isRoad(t)) {
    const paths = roadPaths(t, rot, S);
    const cross = t === 'cruzamento' ? `<circle r="${S * 0.24}" fill="#c7b083" stroke="#6e5631" stroke-width="2"/><circle r="${S * 0.1}" fill="#9c845a" opacity=".6"/>` : '';
    return `<g class="tile road">${ghost ? '' : RIM_SHADOW(S)}
      <polygon points="${hexPts(S * 0.97)}" fill="url(#g-bronze)"/>
      <polygon points="${hexPts(S * 0.9)}" fill="url(#g-road)"/>
      <polygon points="${hexPts(S * 0.9)}" fill="url(#p-field)" opacity=".9"/>
      ${paths.map((d) => roadStroke(d, S)).join('')}${cross}
      <polygon points="${hexPts(S * 0.9)}" fill="none" stroke="rgba(255,250,230,.45)" stroke-width="1.2" transform="translate(-.8,-.8)"/>
    </g>`;
  }
  const power = t === 'rota' ? null : PIECES[t].power;
  const fill = t === 'praca' ? 'url(#g-social)' : `url(#g-${power})`;
  const plaza = t === 'praca'
    ? roadPaths('praca', 0, S).map((d) => `<path d="${d}" stroke="#c7b083" stroke-width="${S * 0.22}" />`).join('') +
      `<polygon points="${hexPts(S * 0.62)}" fill="url(#g-social)" stroke="#d8c48d" stroke-width="${S * 0.07}"/>`
    : '';
  return `<g class="tile ${power || ''}">${ghost ? '' : RIM_SHADOW(S)}
    <polygon points="${hexPts(S * 0.97)}" fill="url(#g-gold)"/>
    <polygon points="${hexPts(S * 0.87)}" fill="${t === 'praca' ? 'url(#g-road)' : fill}"/>
    ${plaza}
    <polygon points="${hexPts(S * 0.87)}" fill="none" stroke="rgba(0,0,0,.35)" stroke-width="1.4"/>
    <polyline points="${hexPts(S * 0.82).split(' ').slice(2, 5).join(' ')}" fill="none" stroke="rgba(255,240,200,.5)" stroke-width="1.6"/>
    <g transform="scale(${t === 'praca' ? scale * 0.72 : scale})">
      <g transform="translate(2.4,3)" opacity=".35" style="filter:none">${icon().replace(/fill="(?!none)[^"]*"/g, 'fill="#000"').replace(/stroke="(?!none)[^"]*"/g, 'stroke="#000"')}</g>
      ${icon()}
    </g>
  </g>`;
}

// ---------- Terrenos ----------
function mountainArt(S, seed) {
  const k = S / 62;
  const peaks = seed % 2
    ? [[-18, 14, 26], [12, 18, 30]]
    : [[-24, 18, 22], [2, 12, 34], [22, 20, 22]];
  let g = '';
  for (const [x, base, h] of peaks) {
    const L = x - h * 0.75, R = x + h * 0.75, top = base - h;
    g += `<path d="M${L} ${base} L${x} ${top} L${R} ${base} Z" fill="#cdb589"/>`;
    g += `<path d="M${x} ${top} L${R} ${base} L${x + 2} ${base} Z" fill="url(#p-hatch)"/>`;
    g += `<path d="M${x} ${top} L${R} ${base} L${x + 2} ${base} Z" fill="rgba(60,35,15,.25)"/>`;
    g += `<path d="M${L} ${base} L${x} ${top} L${R} ${base}" fill="none" stroke="${INK}" stroke-width="2" stroke-linejoin="round"/>`;
    g += `<path d="M${x - 5} ${top + 8} L${x} ${top} L${x + 4} ${top + 6}" fill="none" stroke="#fbf3dc" stroke-width="2.2"/>`;
  }
  return `<g transform="scale(${k})">${g}</g>`;
}
function seaArt(S, seed) {
  const k = S / 62;
  let g = '';
  const rows = [[-22, -16], [6, -2], [-14, 16], [16, 24]];
  rows.forEach(([x, y], i) => {
    if ((seed + i) % 4 === 3) return;
    g += `<path d="M${x - 10} ${y} q5 -6 10 0 q5 -6 10 0" fill="none" stroke="#e8f1ee" stroke-width="1.6" opacity=".8"/>`;
    g += `<path d="M${x - 9} ${y + 2} q5 -5 10 0" fill="none" stroke="#2c4e5a" stroke-width="1" opacity=".5"/>`;
  });
  if (seed === 2) { // serpente marinha
    g += `<path d="M-26 6 q6 -14 12 0 q6 14 12 0 q6 -14 12 0" fill="none" stroke="#2f5560" stroke-width="5" stroke-linecap="round"/>
      <path d="M-26 6 q6 -14 12 0 q6 14 12 0 q6 -14 12 0" fill="none" stroke="#7fae9c" stroke-width="2.4" stroke-linecap="round"/>
      <circle cx="12" cy="1" r="4.5" fill="#7fae9c" stroke="#2f5560" stroke-width="1.6"/><circle cx="13.5" cy="0" r="1" fill="${INK}"/>`;
  }
  if (seed === 5) { // nau
    g += `<path d="M-16 8 L16 8 L10 16 L-10 16 Z" fill="#7a4e26" stroke="${INK}" stroke-width="1.6"/>
      <path d="M0 8 V-18" stroke="${INK}" stroke-width="1.8"/><path d="M1 -16 Q14 -6 1 4 Z" fill="${IVORY}" stroke="${INK}" stroke-width="1.4"/>
      <path d="M-1 -14 Q-12 -6 -1 2 Z" fill="#e9dcb8" stroke="${INK}" stroke-width="1.2"/><path d="M0 -18 l6 2 l-6 2" fill="#a3231f"/>`;
  }
  return `<g transform="scale(${k})">${g}</g>`;
}
function landArt(S, seed) {
  const k = S / 62;
  const tufts = [[-20, -18], [18, -8], [-8, 20], [24, 18], [-26, 6]];
  let g = '';
  tufts.forEach(([x, y], i) => {
    if ((seed * 3 + i) % 3 === 0) return;
    g += `<path d="M${x - 3} ${y} l2 -5 M${x} ${y} l0 -6 M${x + 3} ${y} l-2 -5" stroke="#8a6a35" stroke-width="1" opacity=".45"/>`;
  });
  if (seed % 5 === 1) g += `<g opacity=".5"><circle cx="-14" cy="12" r="5" fill="none" stroke="#6f5a2d" stroke-width="1"/><path d="M-14 17 v5" stroke="#6f5a2d"/></g>`;
  return `<g transform="scale(${k})">${g}</g>`;
}

export function terrainSVG(id, S) {
  const c = CELLS[id];
  const seed = Math.abs(c.q * 7 + c.r * 13) % 7;
  const pts = hexPts(S);
  if (c.kind === 'M') return `<g class="terrain mount"><polygon points="${pts}" fill="url(#g-mount)"/><polygon points="${pts}" fill="url(#p-hatch)" opacity=".25"/>${mountainArt(S, seed)}<polygon points="${pts}" fill="none" stroke="${INK}" stroke-opacity=".55" stroke-width="1.2"/></g>`;
  if (c.kind === 'S') return `<g class="terrain sea"><polygon points="${pts}" fill="url(#g-sea)"/>${seaArt(S, seed)}<polygon points="${pts}" fill="none" stroke="${INK}" stroke-opacity=".5" stroke-width="1.2"/></g>`;
  if (c.kind === 'R') {
    // estrada saindo para fora do mapa (para o lado de fora do tabuleiro)
    const out = c.q < 0 ? 3 : 1;
    const inn = c.q < 0 ? 0 : 4;
    const [x1, y1] = sideMid(out, S * 1.0), [x2, y2] = sideMid(inn, S * 0.9);
    const d = `M${x1.toFixed(1)} ${y1.toFixed(1)} Q${(x1 * 0.1).toFixed(1)} ${(-S * 0.25).toFixed(1)} ${x2.toFixed(1)} ${y2.toFixed(1)}`;
    return `<g class="terrain rota"><polygon points="${pts}" fill="url(#g-land)"/>
      <path d="${d}" fill="none" stroke="#e7b950" stroke-width="${S * 0.2}" stroke-linecap="round" opacity=".85"/>
      <path d="${d}" fill="none" stroke="#8a6a35" stroke-width="1.2" stroke-dasharray="4 5"/>
      <g transform="translate(${(c.q < 0 ? -S * 0.1 : S * 0.1).toFixed(1)},${(S * 0.34).toFixed(1)}) scale(${(S / 62).toFixed(2)})">
        <rect x="-2" y="-16" width="4" height="22" fill="#7a4e26" stroke="${INK}" stroke-width="1.2"/>
        <path d="M-14 -16 H12 L16 -11 L12 -6 H-14 Z" fill="${IVORY}" stroke="${INK}" stroke-width="1.2" transform="${c.q < 0 ? 'scale(-1,1)' : ''}"/>
      </g>
      <text class="rota-lbl" y="${(-S * 0.42).toFixed(1)}" text-anchor="middle" font-size="${(S * 0.2).toFixed(1)}">Rota</text>
      <polygon points="${pts}" fill="none" stroke="${INK}" stroke-opacity=".5" stroke-width="1.2"/></g>`;
  }
  // T e C (base do castelo)
  return `<g class="terrain land"><polygon points="${pts}" fill="url(#g-land)"/><polygon points="${pts}" fill="url(#p-field)"/>${landArt(S, seed)}<polygon class="land-edge" points="${hexPts(S * 0.94)}" fill="none" stroke="#8a6a35" stroke-opacity=".35" stroke-width="1" stroke-dasharray="3 3"/><polygon points="${pts}" fill="none" stroke="${INK}" stroke-opacity=".5" stroke-width="1.2"/></g>`;
}

// ---------- Mapa (moldura de pergaminho) ----------
export function mapBounds(S) {
  // limites do tabuleiro de raio 3, topo plano
  const w = S * 11, h = SQ3 * S * 7;
  return { w, h };
}

function tornEdge(w, h, pad, seed = 1) {
  const r = (i) => { const x = Math.sin(i * 12.9898 + seed * 78.233) * 43758.5453; return x - Math.floor(x); };
  const pts = [];
  const step = 26;
  for (let x = -w / 2; x <= w / 2; x += step) pts.push([x, -h / 2 + (r(x) - 0.5) * pad]);
  for (let y = -h / 2; y <= h / 2; y += step) pts.push([w / 2 + (r(y + 99) - 0.5) * pad, y]);
  for (let x = w / 2; x >= -w / 2; x -= step) pts.push([x, h / 2 + (r(x + 333) - 0.5) * pad]);
  for (let y = h / 2; y >= -h / 2; y -= step) pts.push([-w / 2 + (r(y + 777) - 0.5) * pad, y]);
  return 'M' + pts.map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`).join(' L') + ' Z';
}

function compass(r) {
  const p = (a, len, w) => {
    const rad = (a * Math.PI) / 180, x = Math.cos(rad) * len, y = Math.sin(rad) * len;
    const px = Math.cos(rad + Math.PI / 2) * w, py = Math.sin(rad + Math.PI / 2) * w;
    return [`M0 0 L${px} ${py} L${x} ${y} Z`, `M0 0 L${-px} ${-py} L${x} ${y} Z`];
  };
  let g = `<circle r="${r * 0.78}" fill="none" stroke="${INK}" stroke-width="1" opacity=".6"/><circle r="${r * 0.7}" fill="none" stroke="${INK}" stroke-width=".6" stroke-dasharray="2 3" opacity=".6"/>`;
  for (let i = 0; i < 8; i++) {
    const big = i % 2 === 0;
    const [a, b] = p(i * 45 - 90, big ? r : r * 0.55, big ? r * 0.13 : r * 0.09);
    g += `<path d="${a}" fill="${big ? '#a3231f' : '#d9ac48'}" stroke="${INK}" stroke-width=".8"/><path d="${b}" fill="${IVORY}" stroke="${INK}" stroke-width=".8"/>`;
  }
  g += `<circle r="${r * 0.08}" fill="#d9ac48" stroke="${INK}" stroke-width=".8"/>`;
  g += `<text y="${-r * 1.12}" text-anchor="middle" class="map-ink" font-size="${r * 0.36}">N</text>`;
  return g;
}

function cartouche(w, S) {
  const h = S * 0.42, c = h * 0.7;
  return `<g class="cartouche">
    <path d="M${-w / 2} ${-h} Q${-w / 2 - c} 0 ${-w / 2} ${h} L${w / 2} ${h} Q${w / 2 + c} 0 ${w / 2} ${-h} Z" fill="#efdfb4" stroke="${INK}" stroke-width="1.6"/>
    <path d="M${-w / 2 + 6} ${-h * 0.72} L${w / 2 - 6} ${-h * 0.72} M${-w / 2 + 6} ${h * 0.72} L${w / 2 - 6} ${h * 0.72}" stroke="#a77a26" stroke-width="1.2"/>
    <text text-anchor="middle" y="${(h * 0.32).toFixed(1)}" class="map-title" font-size="${(S * 0.34).toFixed(1)}">Mapa do Reino</text></g>`;
}

// Monta o SVG completo do mapa (camadas vazias para peças e conexões)
export function mapSVG(S, { decor = true, id = 'board' } = {}) {
  const { w, h } = mapBounds(S);
  const W = w + S * 2.4, H = h + S * 1.6;
  let terrain = '';
  for (const cid of CELL_IDS) {
    const [x, y] = cellXY(cid, S);
    terrain += `<g class="cell k-${CELLS[cid].kind}" data-cell="${cid}" transform="translate(${x.toFixed(1)},${y.toFixed(1)})">${terrainSVG(cid, S)}</g>`;
  }
  let edges = '';
  for (const e of EDGES) {
    const [ax, ay] = cellXY(e.a, S), [bx, by] = cellXY(e.b, S);
    edges += `<g class="edge" data-edge="${e.a} ${e.b}" transform="translate(${((ax + bx) / 2).toFixed(1)},${((ay + by) / 2).toFixed(1)})"><circle class="edge-ring" r="${(S * 0.12).toFixed(1)}"/></g>`;
  }
  const deco = decor ? `
    <g class="map-deco">
      <g transform="translate(${(-S * 5.3).toFixed(0)},${(S * 5.45).toFixed(0)})">${compass(S * 0.72)}</g>
      <g transform="translate(${(-S * 4.4).toFixed(0)},${(-S * 5.8).toFixed(0)})">${cartouche(S * 3.0, S)}</g>
      <text class="map-ink map-label" x="${(S * 4.4).toFixed(0)}" y="${(S * 5.4).toFixed(0)}" text-anchor="middle" font-size="${(S * 0.42).toFixed(1)}">Mar das Brumas</text>
      <text class="map-ink map-small" x="${(S * 4.4).toFixed(0)}" y="${(S * 5.95).toFixed(0)}" text-anchor="middle" font-size="${(S * 0.27).toFixed(1)}">Anno Domini MCCCXII</text>
      <text class="map-ink map-label" x="${(S * 4.4).toFixed(0)}" y="${(-S * 5.65).toFixed(0)}" text-anchor="middle" font-size="${(S * 0.42).toFixed(1)}">Serra Velha</text>
    </g>` : '';
  return `<svg id="${id}" class="map" viewBox="${(-W / 2).toFixed(0)} ${(-H / 2).toFixed(0)} ${W.toFixed(0)} ${H.toFixed(0)}" xmlns="http://www.w3.org/2000/svg">
    <g class="parchment">
      <path d="${tornEdge(W - 10, H - 10, 14, 2)}" fill="rgba(20,10,2,.55)" transform="translate(8,12)" filter="url(#f-soft)"/>
      <path d="${tornEdge(W - 10, H - 10, 14, 2)}" fill="url(#g-parch)"/>
      <path d="${tornEdge(W - 10, H - 10, 14, 2)}" fill="#000" filter="url(#f-blot)" opacity=".55"/>
      <path d="${tornEdge(W - 10, H - 10, 14, 2)}" fill="none" stroke="#5a3a18" stroke-width="3" opacity=".55"/>
      <rect x="${(-W / 2 + 22).toFixed(0)}" y="${(-H / 2 + 22).toFixed(0)}" width="${(W - 44).toFixed(0)}" height="${(H - 44).toFixed(0)}" fill="none" stroke="#7a5426" stroke-width="1.4" opacity=".55"/>
      <rect x="${(-W / 2 + 28).toFixed(0)}" y="${(-H / 2 + 28).toFixed(0)}" width="${(W - 56).toFixed(0)}" height="${(H - 56).toFixed(0)}" fill="none" stroke="#7a5426" stroke-width=".7" opacity=".45"/>
    </g>
    ${deco}
    <g class="board-shadow"><polygon points="${hexPts(S * 6.25, Math.PI / 6)}" fill="rgba(60,30,5,.18)" filter="url(#f-soft)"/></g>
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
  const S = 50;
  return `<svg class="tile-svg" viewBox="-56 -56 112 112" width="${size}" height="${size}" aria-hidden="true">${tileSVG(t, rot, S)}</svg>`;
}

export const NEIGH = NEIGHBORS;

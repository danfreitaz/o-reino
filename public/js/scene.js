// O Reino — cenários em SVG: selos de cera, tronos, mesa do conselho, porta, saco, ampulheta, vela, capitular.
import { EMBLEMS, INK, IVORY, POWER_COLORS } from './art.js';

const blob = (r, n = 14, seed = 1, amp = 0.06) => {
  let d = '';
  for (let i = 0; i <= n * 2; i++) {
    const a = (Math.PI * i) / n;
    const k = 1 + Math.sin(i * 2.3 + seed) * amp + Math.cos(i * 1.1 + seed * 3) * amp * 0.6;
    const x = Math.cos(a) * r * k, y = Math.sin(a) * r * k;
    d += `${i ? 'L' : 'M'}${x.toFixed(1)} ${y.toFixed(1)} `;
  }
  return d + 'Z';
};

const crown = (c = '#5a0a08') => `<path d="M-26 14 L-30 -14 L-14 -2 L0 -22 L14 -2 L30 -14 L26 14 Z" fill="${c}" stroke="rgba(255,190,170,.45)" stroke-width="2" stroke-linejoin="round"/><circle cy="-2" r="4" fill="rgba(255,190,170,.5)"/>`;

// Selo de cera. power null = lacrado (desconhecido). cracked: metades para a animação de revelação
export function sealSVG(power, { cracked = false, size = 112, id = Math.random().toString(36).slice(2, 7) } = {}) {
  const wax = power ? `g-wax-${power}` : 'g-wax';
  const waxDefs = power ? `<radialGradient id="g-wax-${power}-${id}" cx=".35" cy=".3" r=".8"><stop offset="0" stop-color="${lighten(POWER_COLORS[power])}"/><stop offset=".6" stop-color="${POWER_COLORS[power]}"/><stop offset="1" stop-color="#1a0a04"/></radialGradient>` : '';
  const fill = power ? `url(#g-wax-${power}-${id})` : `url(#${wax})`;
  const face = (inner, f) => `
    <path d="${blob(46, 16, 2, 0.07)}" fill="rgba(0,0,0,.4)" transform="translate(4,6)"/>
    <path d="${blob(46, 16, 2, 0.07)}" fill="${f}"/>
    <circle r="33" fill="none" stroke="rgba(0,0,0,.35)" stroke-width="3"/>
    <circle r="33" fill="none" stroke="rgba(255,220,200,.3)" stroke-width="1.5" transform="translate(-1.2,-1.2)"/>
    <g transform="scale(.55)" opacity=".9">${inner}</g>
    <ellipse cx="-16" cy="-20" rx="12" ry="6" fill="rgba(255,255,255,.22)" transform="rotate(-30 -16 -20)"/>`;
  const known = power ? face(`<g transform="translate(1.5,2)" opacity=".5">${EMBLEMS[power]('#000')}</g>${EMBLEMS[power]('rgba(255,235,220,.85)')}`, fill) : '';
  const hidden = face(`<g transform="translate(1.5,2)">${crown('rgba(0,0,0,.45)')}</g>${crown()}`, 'url(#g-wax)');
  if (cracked) {
    return `<svg class="seal" viewBox="-56 -56 112 112" width="${size}" height="${size}" aria-hidden="true"><defs>${waxDefs}
      <clipPath id="cl-${id}"><path d="M-60 -60 L4 -60 L-6 -20 L6 6 L-4 30 L2 60 L-60 60Z"/></clipPath>
      <clipPath id="cr-${id}"><path d="M60 -60 L4 -60 L-6 -20 L6 6 L-4 30 L2 60 L60 60Z"/></clipPath></defs>
      <g class="reveal">${known}</g>
      <g class="half-l" clip-path="url(#cl-${id})">${hidden}</g>
      <g class="half-r" clip-path="url(#cr-${id})">${hidden}</g></svg>`;
  }
  return `<svg class="seal" viewBox="-56 -56 112 112" width="${size}" height="${size}" aria-hidden="true"><defs>${waxDefs}</defs>${power ? known : hidden}</svg>`;
}
function lighten(hex) {
  const n = parseInt(hex.slice(1), 16);
  const r = Math.min(255, (n >> 16) + 70), g = Math.min(255, ((n >> 8) & 255) + 70), b = Math.min(255, (n & 255) + 70);
  return `rgb(${r},${g},${b})`;
}

export function stampSVG(text = 'PRONTO') {
  return `<svg class="stamp" viewBox="-40 -40 80 80" aria-hidden="true">
    <path d="${blob(34, 14, 5, 0.08)}" fill="url(#g-wax)" stroke="rgba(0,0,0,.3)"/>
    <circle r="25" fill="none" stroke="rgba(255,220,200,.55)" stroke-width="1.5" stroke-dasharray="3 2"/>
    <text text-anchor="middle" y="5" font-family="Cinzel" font-weight="700" font-size="13" fill="rgba(255,235,220,.9)" transform="rotate(-12)">${text}</text></svg>`;
}

// Trono visto de frente (encosto alto entalhado)
export function throneSVG({ bot = false, empty = false, glow = false } = {}) {
  const velvet = empty ? '#6b5a4a' : '#8e1b17';
  return `<svg class="throne" viewBox="0 0 170 200" aria-hidden="true">
    <defs><linearGradient id="tw" x1="0" x2="1"><stop offset="0" stop-color="#8a5a2c"/><stop offset=".45" stop-color="#5a3517"/><stop offset="1" stop-color="#2f1a09"/></linearGradient></defs>
    <ellipse cx="88" cy="192" rx="70" ry="8" fill="rgba(0,0,0,.45)"/>
    ${glow ? '<ellipse cx="85" cy="90" rx="80" ry="90" fill="rgba(255,200,110,.18)"/>' : ''}
    <path d="M30 190 L34 70 Q34 20 85 8 Q136 20 136 70 L140 190 Z" fill="url(#tw)" stroke="${INK}" stroke-width="3"/>
    <path d="M44 120 L46 72 Q48 34 85 24 Q122 34 124 72 L126 120 Z" fill="${velvet}" stroke="${INK}" stroke-width="2.5"/>
    <path d="M85 30 Q112 40 116 70" fill="none" stroke="rgba(255,200,180,.25)" stroke-width="3"/>
    <circle cx="85" cy="8" r="9" fill="#d9ac48" stroke="${INK}" stroke-width="2.5"/>
    <path d="M60 18 l6 -10 l6 8 M98 18 l6 -10 l6 8" fill="#d9ac48" stroke="${INK}" stroke-width="2"/>
    ${bot ? `<g transform="translate(85 76) scale(.42)"><use href="#i-gear"/></g>` : `<g transform="translate(85 76)"><path d="M-18 -16 L18 -16 L16 8 Q0 22 -16 8 Z" fill="${empty ? '#8a7a66' : '#d9ac48'}" stroke="${INK}" stroke-width="2.4"/><path d="M0 -12 V12 M-11 -3 H11" stroke="${INK}" stroke-width="2" opacity=".55"/></g>`}
    <rect x="22" y="128" width="126" height="22" rx="6" fill="${velvet}" stroke="${INK}" stroke-width="2.5"/>
    <rect x="18" y="146" width="134" height="14" rx="4" fill="url(#tw)" stroke="${INK}" stroke-width="2.5"/>
    <rect x="22" y="104" width="14" height="44" rx="5" fill="url(#tw)" stroke="${INK}" stroke-width="2.5"/>
    <rect x="134" y="104" width="14" height="44" rx="5" fill="url(#tw)" stroke="${INK}" stroke-width="2.5"/>
    <path d="M30 160 L28 192 M140 160 L142 192" stroke="${INK}" stroke-width="8" stroke-linecap="round"/>
    <path d="M30 160 L28 192 M140 160 L142 192" stroke="#5a3517" stroke-width="4" stroke-linecap="round"/>
  </svg>`;
}

// Mesa redonda do conselho vista de cima, com mapa enrolado, velas e peças
export function tableSVG(n = 3) {
  const candles = [[-150, -90], [160, -70], [0, 150]].map(([x, y], i) => `
    <g transform="translate(${x} ${y})"><ellipse rx="22" ry="9" fill="rgba(0,0,0,.35)" transform="translate(6 8)"/>
      <ellipse rx="20" ry="8" fill="#b08a4e" stroke="${INK}" stroke-width="1.5"/>
      <rect x="-8" y="-30" width="16" height="30" rx="3" fill="#efe2c4" stroke="${INK}" stroke-width="1.5"/>
      <path d="M0 -30 Q-6 -42 0 -54 Q6 -42 0 -30 Z" fill="#ffcf6a" class="tflame" style="animation-delay:${i * 0.3}s"/>
      <circle cy="-40" r="26" fill="rgba(255,200,100,.13)"/></g>`).join('');
  return `<svg class="table" viewBox="-300 -240 600 480" aria-hidden="true">
    <defs>
      <radialGradient id="tbl" cx=".4" cy=".35" r=".75"><stop offset="0" stop-color="#9a6634"/><stop offset=".7" stop-color="#5f3a1a"/><stop offset="1" stop-color="#2f1a09"/></radialGradient>
    </defs>
    <ellipse rx="290" ry="230" fill="url(#tbl)" stroke="${INK}" stroke-width="4"/>
    ${[200, 160, 120, 80].map((r, i) => `<ellipse rx="${r * 1.26}" ry="${r}" fill="none" stroke="rgba(30,15,5,.25)" stroke-width="${1 + i * 0.4}"/>`).join('')}
    <ellipse rx="270" ry="212" fill="none" stroke="#d9ac48" stroke-width="3" opacity=".8"/>
    <ellipse rx="262" ry="205" fill="none" stroke="#2a1708" stroke-width="1" opacity=".6"/>
    <g transform="rotate(-8)"><rect x="-120" y="-70" width="240" height="140" fill="#ecdcb0" stroke="${INK}" stroke-width="2"/>
      <rect x="-128" y="-78" width="20" height="156" rx="10" fill="#c9a465" stroke="${INK}" stroke-width="2"/>
      <rect x="108" y="-78" width="20" height="156" rx="10" fill="#c9a465" stroke="${INK}" stroke-width="2"/>
      ${[[-60, -20, '#9b2c22'], [-20, 10, '#4f6b2a'], [20, -18, '#2c4f80'], [56, 16, '#9b2c22']].map(([x, y, c]) => `<polygon points="${hex(18, x, y)}" fill="${c}" stroke="#efe5cc" stroke-width="2"/>`).join('')}
      <path d="M-100 40 q20 -14 40 0 t40 0" fill="none" stroke="#5d8d99" stroke-width="2"/></g>
    ${candles}
    <text y="${n === 2 ? 200 : 205}" text-anchor="middle" font-family="IM Fell English SC" font-size="18" fill="rgba(255,230,180,.5)">${n === 2 ? 'duas cadeiras' : 'três cadeiras'}</text>
  </svg>`;
}
const hex = (s, x, y) => Array.from({ length: 6 }, (_, i) => `${(x + s * Math.cos((Math.PI / 3) * i)).toFixed(1)},${(y + s * Math.sin((Math.PI / 3) * i)).toFixed(1)}`).join(' ');

export function doorSVG(open) {
  return `<svg viewBox="0 0 88 118" aria-hidden="true">
    <path d="M6 116 L6 40 Q6 4 44 4 Q82 4 82 40 L82 116 Z" fill="#2a1708"/>
    ${open ? `<path d="M10 116 L10 42 Q10 10 44 8 L44 116 Z" fill="#ffd98a" opacity=".45"/>
      <path d="M44 8 Q70 12 74 40 L74 116 L56 108 L56 30 Q54 16 44 8 Z" fill="#7a4e26" stroke="${INK}" stroke-width="2"/>`
      : `<path d="M10 116 L10 42 Q10 8 44 8 Q78 8 78 42 L78 116 Z" fill="#7a4e26" stroke="${INK}" stroke-width="2"/>
      <path d="M44 8 V116 M10 50 H78 M10 92 H78" stroke="${INK}" stroke-width="2" opacity=".6"/>
      <rect x="24" y="62" width="40" height="12" rx="3" fill="#8f8f8f" stroke="${INK}" stroke-width="2"/>
      <circle cx="56" cy="84" r="4" fill="#d9ac48" stroke="${INK}" stroke-width="1.5"/>`}
    <path d="M6 116 L6 40 Q6 4 44 4 Q82 4 82 40 L82 116" fill="none" stroke="#a07a3a" stroke-width="4"/></svg>`;
}

export function bagSVG(count) {
  const fill = Math.max(0.25, Math.min(1, count / 15));
  return `<svg viewBox="0 0 120 134" aria-hidden="true">
    <ellipse cx="62" cy="128" rx="46" ry="6" fill="rgba(0,0,0,.4)"/>
    <path d="M60 30 Q${20 - fill * 8} ${60 - fill * 6} ${18 - fill * 6} 98 Q18 126 60 126 Q102 126 ${102 + fill * 6} 98 Q${100 + fill * 8} ${60 - fill * 6} 60 30 Z" fill="#7a4e26" stroke="${INK}" stroke-width="3"/>
    <path d="M60 36 Q30 66 28 98" fill="none" stroke="rgba(255,220,170,.2)" stroke-width="5"/>
    <path d="M38 30 Q60 40 82 30 L76 18 Q60 26 44 18 Z" fill="#5a3517" stroke="${INK}" stroke-width="3"/>
    <path d="M40 30 Q60 38 80 30" fill="none" stroke="#d9ac48" stroke-width="3"/>
    <path d="M80 30 q14 4 12 18" fill="none" stroke="#d9ac48" stroke-width="3"/><circle cx="92" cy="50" r="4" fill="#d9ac48" stroke="${INK}"/>
    <path d="M42 96 h36 M48 104 h24" stroke="rgba(0,0,0,.25)" stroke-width="2"/>
    ${count ? `<polygon points="${hex(11, 54, 16)}" fill="#9b2c22" stroke="#d9ac48" stroke-width="2"/><polygon points="${hex(11, 70, 12)}" fill="#2c4f80" stroke="#d9ac48" stroke-width="2"/>` : ''}
  </svg>`;
}

export function hourglassSVG(frac = 1) {
  const top = Math.max(0, Math.min(1, frac)), bot = 1 - top;
  return `<svg class="hourglass${frac < 0.2 ? ' low' : ''}" viewBox="0 0 60 80" aria-hidden="true">
    <rect x="6" y="2" width="48" height="7" rx="2" fill="#8a5a2c" stroke="${INK}" stroke-width="1.5"/>
    <rect x="6" y="71" width="48" height="7" rx="2" fill="#8a5a2c" stroke="${INK}" stroke-width="1.5"/>
    <path d="M12 9 Q12 32 28 40 Q12 48 12 71 L48 71 Q48 48 32 40 Q48 32 48 9 Z" fill="rgba(220,240,255,.18)" stroke="#e8dcc0" stroke-width="1.6"/>
    <path d="M${30 - 15 * top} ${36 - 24 * top} L${30 + 15 * top} ${36 - 24 * top} L31 38 L29 38 Z" fill="#e7c24e"/>
    <path d="M${30 - 16 * Math.sqrt(bot)} 70 L${30 + 16 * Math.sqrt(bot)} 70 L30 ${70 - 22 * bot} Z" fill="#e7c24e"/>
    ${top > 0 && top < 1 ? '<path d="M30 39 V68" stroke="#e7c24e" stroke-width="1.2" stroke-dasharray="2 2"/>' : ''}
    <path d="M8 9 V71 M52 9 V71" stroke="#6b3a1c" stroke-width="3"/></svg>`;
}

export function candleSVG() {
  return `<svg class="candle" viewBox="0 0 40 48" aria-hidden="true">
    <ellipse cx="20" cy="45" rx="13" ry="3" fill="#b08a4e"/>
    <rect x="13" y="20" width="14" height="25" rx="2" fill="#efe2c4" stroke="${INK}" stroke-width="1.2"/>
    <path d="M20 20 v-3" stroke="${INK}" stroke-width="1.2"/>
    <g class="flame"><circle cx="20" cy="10" r="11" fill="rgba(255,190,90,.25)"/><path d="M20 18 Q13 11 20 1 Q27 11 20 18 Z" fill="#ffc94f"/><path d="M20 17 Q17 13 20 7 Q23 13 20 17 Z" fill="#fff3c4"/></g></svg>`;
}

// Capitular iluminada "O" para o título
export function illuminatedO() {
  let dots = '';
  for (let y = 0; y < 6; y++) for (let x = 0; x < 6; x++) dots += `<circle cx="${36 + x * 25.6 + (y % 2) * 12.8}" cy="${36 + y * 25.6}" r="1.3" fill="#e3c98b" opacity=".35"/>`;
  return `
    <defs><linearGradient id="leaf" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#f6e2a6"/><stop offset=".45" stop-color="#c9a45a"/><stop offset="1" stop-color="#8a6a35"/></linearGradient>
      <radialGradient id="fieldO" cx=".35" cy=".3" r=".9"><stop offset="0" stop-color="#1d3f78"/><stop offset="1" stop-color="#081430"/></radialGradient></defs>
    <rect x="6" y="6" width="188" height="188" rx="3" fill="url(#leaf)"/>
    <rect x="14" y="14" width="172" height="172" fill="url(#fieldO)"/>
    <rect x="20" y="20" width="160" height="160" fill="none" stroke="#e3c98b" stroke-width="1" opacity=".55"/>
    <g clip-path="inset(0)">${dots}</g>
    <path d="M100 34 C146 34 166 64 166 100 C166 136 146 166 100 166 C54 166 34 136 34 100 C34 64 54 34 100 34 Z M100 50 C76 50 64 74 64 100 C64 126 76 150 100 150 C124 150 136 126 136 100 C136 74 124 50 100 50 Z" fill="url(#leaf)" fill-rule="evenodd"/>
    <path d="M100 82 C104 92 108 96 118 100 C108 104 104 108 100 118 C96 108 92 104 82 100 C92 96 96 92 100 82 Z" fill="url(#leaf)"/>`;
}

// Capitular iluminada de uma letra (data do Reino do Dia), com ramagem nas margens
export function illuminatedLetter(ch) {
  return `<svg class="capitular" viewBox="0 0 100 100" aria-hidden="true">
    <defs><linearGradient id="il-leaf" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#f6e2a6"/><stop offset=".45" stop-color="#c9a45a"/><stop offset="1" stop-color="#8a6a35"/></linearGradient>
      <radialGradient id="il-field" cx=".35" cy=".3" r=".9"><stop offset="0" stop-color="#a8392d"/><stop offset="1" stop-color="#4d120d"/></radialGradient></defs>
    <rect x="2" y="2" width="96" height="96" rx="2" fill="url(#il-leaf)"/><rect x="8" y="8" width="84" height="84" fill="url(#il-field)"/>
    <g fill="none" stroke="#e9c76d" stroke-width="1.6" opacity=".75" stroke-linecap="round">
      <path d="M13 87 Q10 60 20 46 Q28 34 16 28 Q10 22 17 15 Q25 13 25 21"/><path d="M87 13 Q90 40 80 54 Q72 66 84 72 Q90 78 83 85 Q75 87 75 79"/>
      <path d="M20 46 q8 -2 9 5 M80 54 q-8 2 -9 -5 M14 70 q8 -4 10 3 M86 30 q-8 4 -10 -3"/></g>
    <g fill="#8fb0e6"><circle cx="29" cy="52" r="2.6"/><circle cx="71" cy="48" r="2.6"/><circle cx="24" cy="74" r="2.2"/><circle cx="76" cy="26" r="2.2"/></g>
    <text x="50" y="73" text-anchor="middle" font-family="Cinzel Decorative, Cinzel, serif" font-weight="900" font-size="64" fill="#2a0906" transform="translate(1.6 2)" opacity=".7">${ch}</text>
    <text x="50" y="73" text-anchor="middle" font-family="Cinzel Decorative, Cinzel, serif" font-weight="900" font-size="64" fill="url(#il-leaf)">${ch}</text></svg>`;
}

// Ilustração do quadro vazio
export function emptyBoardArt() {
  return `<svg viewBox="0 0 150 120" aria-hidden="true">
    <path d="M10 110 L40 60 L60 80 L90 30 L140 110 Z" fill="none" stroke="#e5cf98" stroke-width="2.5" stroke-linejoin="round"/>
    <path d="M84 40 l6 -10 l6 10 M70 112 v-22 h20 v22" fill="none" stroke="#e5cf98" stroke-width="2"/>
    <path d="M86 30 v-16 l14 5 l-14 5" fill="#a3231f" stroke="#e5cf98" stroke-width="1.5"/></svg>`;
}

export const POW_ICON = (p, size = 28) => `<svg viewBox="-50 -50 100 100" width="${size}" height="${size}" aria-hidden="true">${EMBLEMS[p](IVORY)}</svg>`;

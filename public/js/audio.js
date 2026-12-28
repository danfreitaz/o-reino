// O Reino — som. Tudo sintetizado com Web Audio, num único AudioContext.
// Direção sonora: salão de pedra à luz de vela. Alaúde, harpa, flauta doce, bordão de sanfona e tambor de moldura.
// Modos antigos (dórico, mixolídio, eólio). Motivo do reino: Ré–Fá–Sol–Lá (subida da trilha 1, repetida na vitória).
// Efeitos de madeira, cera, papel e metal, afinados na escala de Ré.

const MIX = { musicDefault: 0.10, sfxDefault: 0.55, musicDuck: 0.35, reverbSend: 0.28 };
const LS = { music: 'reino.music', sfx: 'reino.sfx', on: 'reino.radio', mute: 'reino.mute', track: 'reino.track' };

let ctx = null, master, musicBus, musicGain, sfxBus, reverb, revSend, limiter;
const state = {
  musicVol: num(localStorage.getItem(LS.music), MIX.musicDefault),
  sfxVol: num(localStorage.getItem(LS.sfx), MIX.sfxDefault),
  radioOn: localStorage.getItem(LS.on) !== '0',
  muted: localStorage.getItem(LS.mute) === '1',
  track: Math.max(0, +(localStorage.getItem(LS.track) || 0)),
  playing: false, started: false,
};
function num(v, d) { const n = parseFloat(v); return Number.isFinite(n) ? n : d; }
const listeners = new Set();
export const onAudio = (f) => listeners.add(f);
const emit = () => listeners.forEach((f) => { try { f(getState()); } catch { /* */ } });
export function getState() { return { ...state, name: TRACKS[state.track]?.name, ready: !!ctx }; }

function init() {
  if (ctx) return;
  try {
    ctx = new (window.AudioContext || window.webkitAudioContext)();
  } catch { return; }
  limiter = ctx.createDynamicsCompressor();
  limiter.threshold.value = -12; limiter.knee.value = 6; limiter.ratio.value = 14; limiter.attack.value = 0.003; limiter.release.value = 0.2;
  master = ctx.createGain(); master.gain.value = state.muted ? 0 : 1;
  master.connect(limiter); limiter.connect(ctx.destination);
  musicBus = ctx.createGain(); musicGain = ctx.createGain(); musicGain.gain.value = state.musicVol;
  musicBus.connect(musicGain); musicGain.connect(master);
  sfxBus = ctx.createGain(); sfxBus.gain.value = state.sfxVol; sfxBus.connect(master);
  reverb = ctx.createConvolver(); reverb.buffer = impulse(3.2, 2.6);
  revSend = ctx.createGain(); revSend.gain.value = 0.9;
  reverb.connect(revSend); revSend.connect(master);
}
function impulse(sec, decay) {
  const len = Math.floor(ctx.sampleRate * sec), b = ctx.createBuffer(2, len, ctx.sampleRate);
  for (let c = 0; c < 2; c++) {
    const d = b.getChannelData(c);
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, decay) * (i < 400 ? i / 400 : 1);
  }
  return b;
}
let noiseBuf = null;
function noise() {
  if (noiseBuf) return noiseBuf;
  const len = ctx.sampleRate * 2; noiseBuf = ctx.createBuffer(1, len, ctx.sampleRate);
  const d = noiseBuf.getChannelData(0); for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
  return noiseBuf;
}
const mtof = (m) => 440 * Math.pow(2, (m - 69) / 12);

// Primeiro gesto do jogador: destrava o som e inicia a rádio com entrada suave
export function unlock() {
  const first = !ctx;
  init();
  if (!ctx) return;
  if (ctx.state === 'suspended') ctx.resume();
  if (first && state.radioOn && !state.playing) startRadio(true);
  emit();
}
document.addEventListener('visibilitychange', () => {
  if (!ctx) return;
  if (document.hidden) { musicGain.gain.setTargetAtTime(0, ctx.currentTime, 0.15); setTimeout(() => document.hidden && ctx.suspend(), 600); }
  else { ctx.resume(); musicGain.gain.setTargetAtTime(state.musicVol, ctx.currentTime, 0.4); }
});

export function setMusicVol(v) {
  state.musicVol = v; localStorage.setItem(LS.music, v);
  if (ctx) musicGain.gain.setTargetAtTime(v, ctx.currentTime, 0.05);
  emit();
}
export function setSfxVol(v) { state.sfxVol = v; localStorage.setItem(LS.sfx, v); if (ctx) sfxBus.gain.setTargetAtTime(v, ctx.currentTime, 0.05); emit(); }
export function setMuted(m) { state.muted = m; localStorage.setItem(LS.mute, m ? '1' : '0'); if (ctx) master.gain.setTargetAtTime(m ? 0 : 1, ctx.currentTime, 0.05); emit(); }
// A música abaixa por instantes para um efeito importante aparecer
export function duck(sec = 1.6) {
  if (!ctx) return;
  const t = ctx.currentTime;
  musicBus.gain.cancelScheduledValues(t);
  musicBus.gain.setTargetAtTime(MIX.musicDuck, t, 0.05);
  musicBus.gain.setTargetAtTime(1, t + sec, 0.5);
}

// ================= INSTRUMENTOS =================
function out(node, pan = 0, rev = MIX.reverbSend, bus) {
  const p = ctx.createStereoPanner(); p.pan.value = pan;
  node.connect(p); p.connect(bus || musicBus);
  if (rev > 0) { const s = ctx.createGain(); s.gain.value = rev; p.connect(s); s.connect(reverb); }
}
function lute(t, m, dur, vel = 0.5, pan = -0.2, bus) {
  const f = mtof(m);
  const g = ctx.createGain(), lp = ctx.createBiquadFilter();
  lp.type = 'lowpass'; lp.Q.value = 2;
  lp.frequency.setValueAtTime(Math.min(9000, f * 9), t); lp.frequency.exponentialRampToValueAtTime(Math.max(300, f * 1.6), t + 0.5);
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vel * 0.28, t + 0.004);
  g.gain.exponentialRampToValueAtTime(vel * 0.08, t + 0.25); g.gain.exponentialRampToValueAtTime(0.0001, t + Math.max(0.6, dur * 1.4));
  for (const [type, det, amp] of [['sawtooth', -4, 0.5], ['triangle', 5, 0.6], ['square', 1200, 0.06]]) {
    const o = ctx.createOscillator(), a = ctx.createGain();
    o.type = type; o.frequency.value = f; o.detune.value = det + (Math.random() - 0.5) * 4; a.gain.value = amp;
    o.connect(a); a.connect(lp); o.start(t); o.stop(t + Math.max(0.7, dur * 1.5));
  }
  // ataque da palheta
  const n = ctx.createBufferSource(), nf = ctx.createBiquadFilter(), ng = ctx.createGain();
  n.buffer = noise(); nf.type = 'bandpass'; nf.frequency.value = f * 3; nf.Q.value = 3;
  ng.gain.setValueAtTime(vel * 0.12, t); ng.gain.exponentialRampToValueAtTime(0.0001, t + 0.03);
  n.connect(nf); nf.connect(ng); ng.connect(lp); n.start(t, Math.random()); n.stop(t + 0.05);
  lp.connect(g); out(g, pan, 0.25, bus);
}
function harp(t, m, dur, vel = 0.4, pan = 0.25, bus) {
  const f = mtof(m), g = ctx.createGain(), lp = ctx.createBiquadFilter();
  lp.type = 'lowpass'; lp.frequency.setValueAtTime(f * 6, t); lp.frequency.exponentialRampToValueAtTime(f * 2, t + 1.2);
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vel * 0.22, t + 0.006); g.gain.exponentialRampToValueAtTime(0.0001, t + 2.8 + dur * 0.3);
  for (const [type, mul, amp] of [['triangle', 1, 0.8], ['sine', 2, 0.25], ['sine', 3, 0.08]]) {
    const o = ctx.createOscillator(), a = ctx.createGain(); o.type = type; o.frequency.value = f * mul; a.gain.value = amp;
    o.connect(a); a.connect(lp); o.start(t); o.stop(t + 3.2 + dur * 0.3);
  }
  lp.connect(g); out(g, pan, 0.45, bus);
}
function flute(t, m, dur, vel = 0.45, pan = 0.1) {
  const f = mtof(m), g = ctx.createGain(), end = t + dur;
  const atk = 0.06, rel = 0.12;
  g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vel * 0.16, t + atk);
  g.gain.setValueAtTime(vel * 0.14, Math.max(t + atk, end - rel)); g.gain.linearRampToValueAtTime(0.0001, end + rel);
  const o = ctx.createOscillator(), o2 = ctx.createOscillator(), a2 = ctx.createGain();
  o.type = 'sine'; o.frequency.value = f; o2.type = 'triangle'; o2.frequency.value = f * 2; a2.gain.value = 0.12;
  const lfo = ctx.createOscillator(), lg = ctx.createGain();
  lfo.frequency.value = 5 + Math.random() * 0.6; lg.gain.setValueAtTime(0, t); lg.gain.linearRampToValueAtTime(f * 0.006, t + Math.min(0.35, dur));
  lfo.connect(lg); lg.connect(o.frequency); lg.connect(o2.frequency);
  o.connect(g); o2.connect(a2); a2.connect(g);
  // sopro
  const n = ctx.createBufferSource(), nf = ctx.createBiquadFilter(), ng = ctx.createGain();
  n.buffer = noise(); nf.type = 'bandpass'; nf.frequency.value = f * 1.5; nf.Q.value = 1.2; ng.gain.value = vel * 0.05;
  n.connect(nf); nf.connect(ng); ng.connect(g);
  for (const x of [o, o2, lfo]) { x.start(t); x.stop(end + rel + 0.05); }
  n.start(t, Math.random()); n.stop(end + rel + 0.05);
  out(g, pan, 0.4);
}
function drone(t, notes, dur, vel = 0.22) {
  const g = ctx.createGain(), lp = ctx.createBiquadFilter();
  lp.type = 'lowpass'; lp.frequency.value = 900; lp.Q.value = 0.7;
  g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vel * 0.1, t + 1.2);
  g.gain.setValueAtTime(vel * 0.1, t + dur - 1); g.gain.linearRampToValueAtTime(0.0001, t + dur + 0.5);
  for (const m of notes) for (const det of [-6, 6]) {
    const o = ctx.createOscillator(); o.type = 'sawtooth'; o.frequency.value = mtof(m); o.detune.value = det;
    o.connect(lp); o.start(t); o.stop(t + dur + 0.6);
  }
  // leve ondulação da roda da sanfona
  const lfo = ctx.createOscillator(), lg = ctx.createGain(); lfo.frequency.value = 0.18; lg.gain.value = 180;
  lfo.connect(lg); lg.connect(lp.frequency); lfo.start(t); lfo.stop(t + dur + 0.6);
  lp.connect(g); out(g, 0, 0.35);
}
function drum(t, vel = 0.6, high = false) {
  const g = ctx.createGain(), o = ctx.createOscillator();
  o.type = 'sine'; o.frequency.setValueAtTime(high ? 210 : 120, t); o.frequency.exponentialRampToValueAtTime(high ? 140 : 55, t + 0.18);
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vel * (high ? 0.22 : 0.42), t + 0.005); g.gain.exponentialRampToValueAtTime(0.0001, t + (high ? 0.18 : 0.42));
  o.connect(g); o.start(t); o.stop(t + 0.5);
  const n = ctx.createBufferSource(), nf = ctx.createBiquadFilter(), ng = ctx.createGain();
  n.buffer = noise(); nf.type = 'lowpass'; nf.frequency.value = high ? 2600 : 900;
  ng.gain.setValueAtTime(vel * (high ? 0.12 : 0.1), t); ng.gain.exponentialRampToValueAtTime(0.0001, t + 0.12);
  n.connect(nf); nf.connect(ng); ng.connect(g); n.start(t, Math.random()); n.stop(t + 0.15);
  out(g, high ? 0.3 : -0.1, 0.18);
}

// ================= COMPOSIÇÃO =================
const NOTE = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
function parseMel(str) {
  // "D5/1 F5/.5 r/1 | ..." -> [{m, d}]
  return str.replace(/\|/g, ' ').trim().split(/\s+/).map((tok) => {
    const [n, d] = tok.split('/');
    if (n === 'r') return { m: null, d: +d };
    const acc = n[1] === '#' ? 1 : n[1] === 'b' ? -1 : 0;
    const oct = +n.slice(acc ? 2 : 1);
    return { m: 12 * (oct + 1) + NOTE[n[0]] + acc, d: +d };
  });
}
const CH = { // acordes (MIDI na região grave/média)
  Dm: [50, 57, 62, 65], F: [53, 57, 60, 65], C: [48, 55, 60, 64], G: [43, 55, 59, 62], Am: [45, 52, 57, 60],
  Em: [40, 52, 55, 59], D: [50, 57, 62, 66],
};
// desce a melodia duas notas na escala (terça abaixo), para a segunda voz
function thirdBelow(mel, scale) {
  return mel.map(({ m, d }) => {
    if (m == null) return { m, d };
    let k = m - 1, steps = 0;
    while (steps < 2 && k > m - 6) { if (scale.includes(((k % 12) + 12) % 12)) steps++; if (steps < 2) k--; }
    return { m: k, d };
  });
}

const T1 = { // A Corte ao Entardecer — Ré dórico, 3/4
  name: 'A Corte ao Entardecer', bpm: 76, beats: 3, scale: [2, 4, 5, 7, 9, 11, 0], droneN: [38, 45],
  A: { mel: 'D5/1 F5/1 G5/1 | A5/2 G5/1 | F5/1 E5/1 D5/1 | E5/3 | F5/1 G5/1 A5/1 | C6/2 B5/1 | A5/1 G5/1 E5/1 | D5/3', ch: ['Dm', 'Dm', 'C', 'Am', 'F', 'C', 'C', 'Dm'] },
  B: { mel: 'A5/1 C6/1 D6/1 | C6/2 A5/1 | G5/1 A5/1 B5/1 | A5/3 | G5/1 F5/1 E5/1 | F5/2 D5/1 | E5/1 F5/1 E5/1 | D5/3', ch: ['F', 'Am', 'G', 'Am', 'C', 'Dm', 'C', 'Dm'] },
  C: { mel: 'F5/2 A5/1 | C6/1 A5/1 F5/1 | G5/2 B5/1 | D6/3 | C6/1 B5/1 A5/1 | G5/1 F5/1 E5/1 | F5/1 E5/1 C5/1 | D5/3', ch: ['F', 'F', 'G', 'G', 'Am', 'C', 'Am', 'Dm'] },
  form: [['intro', 'A', 'lute'], ['A', 'flute'], ['B', 'lute'], ['A', 'lute8'], ['breath', 'A'], ['C', 'flute'], ['B', 'harpLead'], ['A', 'duet'], ['outro', 'A']],
  acc: 'arp3', drum: false,
};
const T2 = { // Feira de Pedra Alta — Sol mixolídio, 4/4
  name: 'Feira de Pedra Alta', bpm: 112, beats: 4, scale: [7, 9, 11, 0, 2, 4, 5], droneN: [43, 50],
  A: { mel: 'G5/.5 A5/.5 B5/1 D6/1 B5/1 | C6/.5 B5/.5 A5/1 G5/2 | F5/1 A5/1 C6/1 A5/1 | G5/1 F5/1 D5/2 | G5/.5 A5/.5 B5/1 D6/1 E6/1 | D6/.5 C6/.5 B5/1 A5/2 | F5/1 G5/.5 A5/.5 B5/1 A5/1 | G5/4', ch: ['G', 'C', 'F', 'Dm', 'G', 'C', 'F', 'G'] },
  B: { mel: 'D6/1 D6/.5 E6/.5 F6/1 E6/1 | D6/1 C6/1 A5/2 | C6/1 C6/.5 D6/.5 E6/1 D6/1 | C6/1 B5/1 G5/2 | A5/.5 B5/.5 C6/1 B5/.5 A5/.5 G5/1 | F5/1 A5/1 C6/2 | B5/1 A5/.5 G5/.5 F5/1 A5/1 | G5/4', ch: ['Dm', 'F', 'C', 'G', 'Am', 'F', 'G', 'G'] },
  C: { mel: 'E5/2 D5/1 C5/1 | D5/3 r/1 | F5/2 E5/1 D5/1 | E5/3 r/1 | G5/1 F5/1 E5/1 D5/1 | C5/2 D5/2 | B4/1 C5/1 D5/1 E5/1 | D5/4', ch: ['C', 'Dm', 'F', 'C', 'C', 'F', 'G', 'Dm'] },
  form: [['intro', 'A', 'lute'], ['A', 'flute'], ['A', 'lute8'], ['B', 'flute'], ['C', 'harpLead'], ['breath', 'A'], ['B', 'duet'], ['A', 'duet'], ['outro', 'A']],
  acc: 'strum4', drum: true,
};
const T3 = { // Vigília da Torre — Lá eólio, 4/4 lento
  name: 'Vigília da Torre', bpm: 62, beats: 4, scale: [9, 11, 0, 2, 4, 5, 7], droneN: [33, 40],
  A: { mel: 'E5/2 A5/1 G5/1 | F5/2 E5/2 | D5/1 E5/1 F5/1 D5/1 | E5/4 | E5/2 C6/1 B5/1 | A5/2 G5/1 F5/1 | E5/1 D5/1 C5/1 B4/1 | A4/4', ch: ['Am', 'F', 'Dm', 'Em', 'Am', 'F', 'Em', 'Am'] },
  B: { mel: 'C5/1 D5/1 E5/2 | G5/1 F5/1 E5/2 | A5/1 G5/1 F5/1 E5/1 | D5/4 | F5/1 E5/1 D5/2 | E5/1 D5/1 C5/2 | B4/1 C5/1 D5/1 B4/1 | A4/4', ch: ['C', 'C', 'F', 'Dm', 'Dm', 'Am', 'G', 'Am'] },
  C: { mel: 'A5/3 G5/1 | F5/2 A5/2 | G5/1 F5/1 E5/1 D5/1 | C5/4 | D5/2 F5/2 | E5/1 D5/1 C5/1 D5/1 | E5/3 D5/1 | E5/4', ch: ['F', 'Dm', 'C', 'Am', 'Dm', 'Am', 'Em', 'Em'] },
  form: [['intro', 'A', 'harp'], ['A', 'flute'], ['B', 'harpLead'], ['breath', 'A'], ['C', 'flute'], ['A', 'duet'], ['B', 'lute'], ['outro', 'A']],
  acc: 'harpArp', drum: false,
};
export const TRACKS = [T1, T2, T3];

// Monta a lista de eventos de uma faixa (em batidas)
function build(tr) {
  const ev = [];
  let beat = 0;
  const bar = tr.beats;
  const accomp = (chords, from, soft = 1, style = tr.acc) => {
    chords.forEach((c, i) => {
      const notes = CH[c], b0 = from + i * bar;
      if (style === 'arp3') {
        const seq = [0, 1, 2, 3, 2, 1];
        seq.forEach((k, j) => ev.push({ b: b0 + j * 0.5, f: 'lute', m: notes[k] + (k === 0 ? 0 : 0), d: 0.5, v: (j === 0 ? 0.55 : 0.36) * soft, pan: -0.3 }));
      } else if (style === 'strum4') {
        for (let q = 0; q < 4; q++) {
          const v = (q === 0 ? 0.5 : q === 2 ? 0.4 : 0.28) * soft;
          if (q === 0 || q === 2) ev.push({ b: b0 + q, f: 'lute', m: notes[0], d: 1, v, pan: -0.35 });
          notes.slice(1).forEach((m, s) => ev.push({ b: b0 + q + 0.5 + s * 0.02, f: 'lute', m, d: 0.5, v: v * 0.6, pan: -0.25 }));
        }
      } else { // harpArp
        [0, 1, 2, 3, 2, 3, 1, 2].forEach((k, j) => ev.push({ b: b0 + j * 0.5, f: 'harp', m: notes[k] + 12, d: 0.5, v: 0.3 * soft, pan: 0.3 }));
      }
    });
  };
  const melody = (mel, from, inst, oct = 0, vel = 0.5) => {
    let b = from;
    for (const n of mel) {
      if (n.m != null) ev.push({ b, f: inst, m: n.m + oct, d: n.d, v: vel, pan: inst === 'flute' ? 0.15 : inst === 'harp' ? 0.35 : -0.1 });
      b += n.d;
    }
  };
  for (const [kind, sec, inst] of tr.form) {
    const S = tr[sec === 'intro' || sec === 'outro' || sec === 'breath' ? 'A' : sec] || tr.A;
    const len = (kind === 'intro' || kind === 'outro' || kind === 'breath' ? 4 : 8) * bar;
    const chords = kind === 'outro' ? S.ch.slice(4) : S.ch.slice(0, len / bar);
    ev.push({ b: beat, f: 'drone', notes: tr.droneN, d: len, v: kind === 'breath' ? 0.28 : 0.2 });
    if (kind === 'intro') {
      accomp(chords, beat, 0.8, tr.acc === 'harpArp' ? 'harpArp' : tr.acc);
      melody(parseMel(S.mel).slice(0, 4), beat + 2 * bar, 'harp', 0, 0.35);
    } else if (kind === 'breath') {
      accomp(chords, beat, 0.6, 'harpArp');
    } else if (kind === 'outro') {
      accomp(chords, beat, 0.6, tr.acc === 'strum4' ? 'harpArp' : tr.acc);
      const last = parseMel(S.mel); melody(last.slice(-4), beat + bar, 'flute', 0, 0.35);
    } else {
      const mel = parseMel(S.mel);
      accomp(S.ch, beat, 1);
      if (inst === 'flute') melody(mel, beat, 'flute', 0, 0.5);
      else if (inst === 'lute') melody(mel, beat, 'lute', -12, 0.6);
      else if (inst === 'lute8') { melody(mel, beat, 'lute', 0, 0.5); melody(thirdBelow(mel, tr.scale), beat, 'harp', -12, 0.25); }
      else if (inst === 'harpLead') melody(mel, beat, 'harp', 0, 0.5);
      else if (inst === 'duet') { melody(mel, beat, 'flute', 0, 0.48); melody(thirdBelow(mel, tr.scale), beat, 'lute', -12, 0.38); }
      if (tr.drum) for (let k = 0; k < len / bar; k++) {
        const b0 = beat + k * bar;
        ev.push({ b: b0, f: 'drum', v: 0.6 }); ev.push({ b: b0 + 1.5, f: 'drum', v: 0.35, high: true });
        ev.push({ b: b0 + 2, f: 'drum', v: 0.5 }); ev.push({ b: b0 + 3, f: 'drum', v: 0.3, high: true }); ev.push({ b: b0 + 3.5, f: 'drum', v: 0.25, high: true });
      }
    }
    beat += len;
  }
  ev.sort((a, b) => a.b - b.b);
  return { ev, total: beat + 4 };
}

let sched = null;
function playTrack(i, fadeIn = 2.5) {
  stopTrack(0.8);
  const tr = TRACKS[i]; const { ev, total } = build(tr);
  const spb = 60 / tr.bpm;
  const t0 = ctx.currentTime + 0.3;
  let idx = 0;
  const my = { stopped: false };
  musicBus.gain.cancelScheduledValues(ctx.currentTime);
  musicBus.gain.setValueAtTime(0.0001, ctx.currentTime);
  musicBus.gain.linearRampToValueAtTime(1, ctx.currentTime + fadeIn);
  const tick = () => {
    if (my.stopped) return;
    const horizon = ctx.currentTime + 0.6;
    while (idx < ev.length) {
      const e = ev[idx];
      // pequenas variações humanas de tempo e intensidade
      const t = t0 + e.b * spb + (e.f === 'drone' ? 0 : (Math.random() - 0.5) * 0.018);
      if (t > horizon) break;
      const v = (e.v || 0.5) * (0.9 + Math.random() * 0.2);
      if (e.f === 'lute') lute(t, e.m, e.d * spb, v, e.pan);
      else if (e.f === 'harp') harp(t, e.m, e.d * spb, v, e.pan);
      else if (e.f === 'flute') flute(t, e.m, e.d * spb * 0.95, v, e.pan);
      else if (e.f === 'drone') drone(t, e.notes, e.d * spb, v);
      else if (e.f === 'drum') drum(t, v, e.high);
      idx++;
    }
    if (ctx.currentTime > t0 + total * spb) { // fim da faixa: próxima
      state.track = (state.track + 1) % TRACKS.length; localStorage.setItem(LS.track, state.track);
      playTrack(state.track, 3); emit(); return;
    }
    my.timer = setTimeout(tick, 150);
  };
  tick();
  sched = my;
}
function stopTrack(fade = 0.6) {
  if (!sched) return;
  sched.stopped = true; clearTimeout(sched.timer);
  if (ctx) { const t = ctx.currentTime; musicBus.gain.cancelScheduledValues(t); musicBus.gain.setTargetAtTime(0.0001, t, fade / 3); }
  sched = null;
}
function startRadio(soft) { if (!ctx) return; state.playing = true; playTrack(state.track, soft ? 4 : 1.5); emit(); }
export function toggleRadio() {
  unlock(); if (!ctx) return;
  if (state.playing) { stopTrack(); state.playing = false; state.radioOn = false; }
  else { state.radioOn = true; startRadio(); }
  localStorage.setItem(LS.on, state.radioOn ? '1' : '0'); emit();
}
export function nextTrack(dir = 1) {
  unlock(); if (!ctx) return;
  state.track = (state.track + dir + TRACKS.length) % TRACKS.length; localStorage.setItem(LS.track, state.track);
  state.radioOn = true; localStorage.setItem(LS.on, '1');
  startRadio(); emit();
}

// ================= EFEITOS =================
const lastVar = {};
let active = 0;
function sfxOk() { return ctx && !state.muted && active < 14; }
function track(sec) { active++; setTimeout(() => active--, sec * 1000 + 50); }
function variant(name, n) { let k; do { k = Math.floor(Math.random() * n); } while (n > 1 && k === lastVar[name]); lastVar[name] = k; return k; }
function nburst(t, { type = 'bandpass', f = 1000, q = 1, dur = 0.1, vol = 0.3, pan = 0, rev = 0.1, f2 }) {
  const n = ctx.createBufferSource(), fl = ctx.createBiquadFilter(), g = ctx.createGain();
  n.buffer = noise(); fl.type = type; fl.frequency.setValueAtTime(f, t); fl.Q.value = q;
  if (f2) fl.frequency.exponentialRampToValueAtTime(f2, t + dur);
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.004); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  n.connect(fl); fl.connect(g); n.start(t, Math.random() * 1.5); n.stop(t + dur + 0.02);
  out(g, pan, rev, sfxBus);
}
function tone(t, f, { type = 'sine', dur = 0.3, vol = 0.2, pan = 0, rev = 0.2, f2, atk = 0.004 }) {
  const o = ctx.createOscillator(), g = ctx.createGain();
  o.type = type; o.frequency.setValueAtTime(f, t); if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + dur);
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + atk); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g); o.start(t); o.stop(t + dur + 0.05);
  out(g, pan, rev, sfxBus);
}
function bell(t, m, vol = 0.18, pan = 0, len = 2.2) {
  const f = mtof(m);
  [[1, 1], [2.01, 0.5], [2.76, 0.32], [5.4, 0.14], [0.5, 0.25]].forEach(([r, a]) => tone(t, f * r, { dur: len * (r < 1 ? 1.4 : 1 / Math.sqrt(r)), vol: vol * a, pan, rev: 0.45 }));
}

const SFX = {
  // madeira: clique e botões
  click() { const t = ctx.currentTime, k = variant('click', 4); nburst(t, { f: 1700 + k * 180, q: 4, dur: 0.05, vol: 0.22 }); tone(t, 220 + k * 25, { dur: 0.06, vol: 0.12, rev: 0.05 }); },
  hover() { const t = ctx.currentTime; nburst(t, { f: 3000 + Math.random() * 800, q: 6, dur: 0.025, vol: 0.035, rev: 0 }); },
  select() { const t = ctx.currentTime, k = variant('sel', 4); nburst(t, { f: 1200 + k * 150, q: 3, dur: 0.07, vol: 0.18 }); tone(t, [587, 659, 698, 784][k], { type: 'triangle', dur: 0.12, vol: 0.06 }); },
  rotate() { const t = ctx.currentTime; nburst(t, { type: 'bandpass', f: 900, q: 2, dur: 0.09, vol: 0.12, f2: 1600 }); nburst(t + 0.05, { f: 2200, q: 5, dur: 0.03, vol: 0.1 }); },
  // peça assentada: baque de madeira + poeira
  place() {
    const t = ctx.currentTime, k = variant('place', 5);
    tone(t, 140 - k * 8, { dur: 0.22, vol: 0.38, f2: 70, rev: 0.12 });
    nburst(t, { type: 'lowpass', f: 700 + k * 60, dur: 0.12, vol: 0.32, rev: 0.15 });
    nburst(t + 0.012, { f: 2400, q: 2, dur: 0.05, vol: 0.12 });
    nburst(t + 0.05, { type: 'highpass', f: 3000, dur: 0.25, vol: 0.025, rev: 0.3 });
  },
  // Reino do Dia: baque pesado das peças da saída
  thud() {
    const t = ctx.currentTime, k = variant('thud', 3);
    tone(t, 96 - k * 7, { dur: 0.5, vol: 0.55, f2: 38, rev: 0.25 });
    nburst(t, { type: 'lowpass', f: 420 + k * 50, dur: 0.22, vol: 0.42, rev: 0.25 });
    nburst(t + 0.01, { f: 1500, q: 1.5, dur: 0.05, vol: 0.14 });
    nburst(t + 0.08, { type: 'highpass', f: 2600, dur: 0.45, vol: 0.03, rev: 0.4 });
  },
  // Reino do Dia: o fio de ouro muda de selo
  thread() { const t = ctx.currentTime; [2794, 3520, 4186].forEach((f, i) => tone(t + i * 0.055, f * (0.99 + Math.random() * 0.02), { dur: 0.28, vol: 0.028, rev: 0.4 })); },
  draw() { const t = ctx.currentTime; nburst(t, { type: 'bandpass', f: 600, q: 0.8, dur: 0.22, vol: 0.1, f2: 2000 }); nburst(t + 0.12, { f: 1500, q: 3, dur: 0.05, vol: 0.1 }); },
  // pontos por poder
  gain_militar() { const t = ctx.currentTime; nburst(t, { type: 'highpass', f: 2500, dur: 0.35, vol: 0.12, f2: 7000, rev: 0.3 }); tone(t, 1318, { type: 'triangle', dur: 0.5, vol: 0.05, rev: 0.4 }); tone(t + 0.02, 1975, { dur: 0.4, vol: 0.03, rev: 0.4 }); },
  gain_economico() { const t = ctx.currentTime; [0, 0.07, 0.15].forEach((d, i) => { tone(t + d, [2349, 2637, 3136][i] * (0.98 + Math.random() * 0.04), { dur: 0.25, vol: 0.06, rev: 0.25 }); tone(t + d, 5400 + i * 300, { dur: 0.08, vol: 0.025, rev: 0.1 }); }); },
  gain_social() { bell(ctx.currentTime, 81, 0.1, 0.2, 1.6); },
  loss() { const t = ctx.currentTime; tone(t, 196, { type: 'triangle', dur: 0.35, vol: 0.12, f2: 147 }); nburst(t, { type: 'lowpass', f: 400, dur: 0.18, vol: 0.12 }); },
  complex() { const t = ctx.currentTime; duck(2.4); [62, 66, 69, 74].forEach((m, i) => bell(t + i * 0.11, m + 12, 0.09, (i - 1.5) * 0.3, 2.4)); },
  // ação inválida: duas batidas secas
  error() { const t = ctx.currentTime; [0, 0.11].forEach((d) => { tone(t + d, 110, { type: 'square', dur: 0.07, vol: 0.06, rev: 0.05 }); nburst(t + d, { type: 'lowpass', f: 500, dur: 0.06, vol: 0.18 }); }); },
  // sua vez: trompa em Ré–Lá
  yourTurn() {
    const t = ctx.currentTime; duck(1.8);
    [[62, 0, 0.32], [69, 0.24, 0.6]].forEach(([m, d, len]) => {
      const f = mtof(m), o = ctx.createOscillator(), o2 = ctx.createOscillator(), lp = ctx.createBiquadFilter(), g = ctx.createGain();
      o.type = 'sawtooth'; o2.type = 'sawtooth'; o.frequency.value = f; o2.frequency.value = f; o2.detune.value = 7;
      lp.type = 'lowpass'; lp.frequency.setValueAtTime(300, t + d); lp.frequency.linearRampToValueAtTime(1500, t + d + 0.12); lp.frequency.linearRampToValueAtTime(900, t + d + len);
      g.gain.setValueAtTime(0.0001, t + d); g.gain.linearRampToValueAtTime(0.09, t + d + 0.07); g.gain.setValueAtTime(0.08, t + d + len - 0.08); g.gain.linearRampToValueAtTime(0.0001, t + d + len + 0.1);
      o.connect(lp); o2.connect(lp); lp.connect(g); o.start(t + d); o2.start(t + d); o.stop(t + d + len + 0.2); o2.stop(t + d + len + 0.2);
      out(g, 0, 0.35, sfxBus);
    });
  },
  // selo de cera
  seal() { const t = ctx.currentTime; tone(t, 90, { dur: 0.25, vol: 0.4, f2: 50 }); nburst(t, { type: 'lowpass', f: 500, dur: 0.15, vol: 0.3 }); nburst(t + 0.03, { f: 1800, q: 1, dur: 0.12, vol: 0.08 }); },
  crack() { const t = ctx.currentTime; nburst(t, { type: 'highpass', f: 1800, dur: 0.06, vol: 0.25 }); nburst(t + 0.04, { f: 900, q: 3, dur: 0.08, vol: 0.18 }); nburst(t + 0.09, { type: 'highpass', f: 2500, dur: 0.05, vol: 0.12 }); },
  // papel
  paper() { const t = ctx.currentTime, k = variant('paper', 3); for (let i = 0; i < 4; i++) nburst(t + i * 0.035 + Math.random() * 0.02, { type: 'bandpass', f: 2000 + k * 500 + Math.random() * 1500, q: 0.7, dur: 0.06, vol: 0.06 }); },
  unroll() { const t = ctx.currentTime; nburst(t, { type: 'bandpass', f: 1500, q: 0.6, dur: 0.7, vol: 0.09, f2: 4000 }); for (let i = 0; i < 8; i++) nburst(t + i * 0.08, { f: 2500 + Math.random() * 2000, q: 2, dur: 0.03, vol: 0.04 }); },
  // pena escrevendo (digitação): bem baixo
  quill() { const t = ctx.currentTime; nburst(t, { type: 'highpass', f: 4500 + Math.random() * 1500, dur: 0.03, vol: 0.025, rev: 0 }); },
  join() { const t = ctx.currentTime; bell(t, 86, 0.07, 0.3, 1.2); bell(t + 0.09, 81, 0.06, -0.3, 1.2); },
  leave() { const t = ctx.currentTime; bell(t, 79, 0.06, 0, 1); bell(t + 0.12, 74, 0.05, 0, 1.2); },
  tick() { const t = ctx.currentTime; nburst(t, { f: 3200, q: 8, dur: 0.02, vol: 0.12, rev: 0.05 }); tone(t, 1200, { dur: 0.03, vol: 0.03 }); },
  coin() { SFX.gain_economico(); },
  victory() {
    const t = ctx.currentTime; duck(5);
    // motivo do reino Ré–Fá#–Lá–Ré, em trompa e sinos
    [[62, 0], [66, 0.22], [69, 0.44], [74, 0.7]].forEach(([m, d], i) => { bell(t + d, m + 12, 0.1, (i - 1.5) * 0.25, 3); lute(t + d, m - 12, 1, 0.5, 0, sfxBus); });
    [50, 57, 62, 66].forEach((m) => lute(t + 1.1, m, 2, 0.45, 0, sfxBus));
    drum(t + 0.7, 0.6); drum(t + 1.1, 0.7);
  },
  defeat() {
    const t = ctx.currentTime; duck(4);
    [[69, 0], [65, 0.35], [64, 0.7], [62, 1.1]].forEach(([m, d]) => lute(t + d, m - 12, 1.2, 0.5, 0, sfxBus));
    [50, 53, 57].forEach((m) => harp(t + 1.5, m, 2, 0.35, 0, sfxBus));
  },
  tie() {
    const t = ctx.currentTime; duck(4);
    [[62, 0], [69, 0.3]].forEach(([m, d]) => { bell(t + d, m + 12, 0.09, -0.3, 2.4); bell(t + d, m + 12, 0.09, 0.3, 2.4); });
    [50, 57, 62].forEach((m) => harp(t + 0.7, m, 2, 0.3, 0, sfxBus));
  },
};
let lastHover = 0, lastQuill = 0;
export function sfx(name) {
  if (!sfxOk()) return;
  const now = performance.now();
  if (name === 'hover') { if (now - lastHover < 90) return; lastHover = now; }
  if (name === 'quill') { if (now - lastQuill < 60) return; lastQuill = now; }
  try { SFX[name]?.(); track(0.5); } catch { /* um erro de áudio nunca trava o jogo */ }
}

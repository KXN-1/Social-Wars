// audio.js — Efectos de sonido sintetizados con Web Audio API (sin archivos externos): disparos, explosiones,
// motores, sirenas, rugidos de monstruos y aterrizaje de cápsulas.

let actx = null;
let soundOn = true;
const lastPlayed = {}; // evita saturar con sonidos repetidos (flechas, golpes...)

/** Activa/desactiva el sonido. */
export function setSoundEnabled(v) {
  soundOn = !!v;
}

/** El navegador exige un gesto del usuario para iniciar el audio. */
export function unlockAudio() {
  if (!actx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    actx = new AC();
  }
  if (actx.state === 'suspended') actx.resume();
}

/** Tono simple con envolvente. */
function tone(freq, dur, type = 'sine', vol = 0.12, slideTo = null, delay = 0) {
  const t = actx.currentTime + delay;
  const o = actx.createOscillator();
  const g = actx.createGain();
  o.type = type;
  o.frequency.setValueAtTime(freq, t);
  if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(vol, t + 0.01);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(actx.destination);
  o.start(t);
  o.stop(t + dur + 0.05);
}

/** Ruido filtrado (golpes, explosiones, martillazos). */
function noise(dur, vol = 0.2, filterFreq = 1200, delay = 0) {
  const t = actx.currentTime + delay;
  const len = Math.floor(actx.sampleRate * dur);
  const buf = actx.createBuffer(1, len, actx.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = actx.createBufferSource();
  src.buffer = buf;
  const f = actx.createBiquadFilter();
  f.type = 'lowpass';
  f.frequency.value = filterFreq;
  const g = actx.createGain();
  g.gain.value = vol;
  src.connect(f).connect(g).connect(actx.destination);
  src.start(t);
}

/** Secuencia de notas (arpegio). */
const arp = (notes, step, type = 'triangle', vol = 0.1) =>
  notes.forEach((n, i) => tone(n, step * 1.6, type, vol, null, i * step));

/** Ruido con filtro paso alto (disparos secos). */
function crack(dur, vol, freq = 1800, delay = 0) {
  const t = actx.currentTime + delay;
  const len = Math.floor(actx.sampleRate * dur);
  const buf = actx.createBuffer(1, len, actx.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3);
  const src = actx.createBufferSource(); src.buffer = buf;
  const f = actx.createBiquadFilter(); f.type = 'highpass'; f.frequency.value = freq;
  const g = actx.createGain(); g.gain.value = vol;
  src.connect(f).connect(g).connect(actx.destination);
  src.start(t);
}

const SFX = {
  click: () => tone(660, 0.05, 'square', 0.04),
  coin: () => { tone(988, 0.08, 'square', 0.05); tone(1319, 0.14, 'square', 0.05, null, 0.07); },
  build: () => { noise(0.08, 0.25, 900); crack(0.05, 0.2, 2500, 0.12); noise(0.08, 0.2, 900, 0.24); },
  complete: () => arp([523, 659, 784, 1047], 0.08),
  levelup: () => arp([523, 659, 784, 1047, 1319, 1568], 0.09, 'square', 0.07),
  error: () => tone(170, 0.2, 'sawtooth', 0.06, 110),
  train: () => { tone(440, 0.08, 'triangle', 0.07, 660); crack(0.04, 0.12, 3000, 0.05); },
  deploy: () => { noise(0.12, 0.12, 700); tone(300, 0.08, 'square', 0.03, 200); },
  hit: () => { noise(0.07, 0.2, 1500); tone(120, 0.08, 'sine', 0.08, 70); },
  shot: () => { crack(0.07, 0.22, 1500); tone(180, 0.05, 'square', 0.03, 90); },
  sniper: () => { crack(0.12, 0.3, 900); tone(90, 0.25, 'sine', 0.08, 50); },
  mg: () => { for (let i = 0; i < 3; i++) crack(0.04, 0.16, 1800, i * 0.07); },
  cannon: () => { noise(0.35, 0.35, 380); tone(70, 0.3, 'sine', 0.18, 35); },
  thump: () => { tone(160, 0.12, 'sine', 0.12, 80); noise(0.06, 0.1, 600); },
  laser: () => tone(1800, 0.18, 'sawtooth', 0.04, 300),
  rocket: () => { noise(0.5, 0.12, 2200); tone(300, 0.5, 'sawtooth', 0.02, 900); },
  boom: () => { noise(0.5, 0.38, 450); tone(95, 0.4, 'sine', 0.18, 35); },
  collapse: () => { noise(0.9, 0.35, 300); noise(0.4, 0.2, 1200, 0.15); tone(60, 0.6, 'sine', 0.15, 30); },
  siren: () => { tone(520, 0.45, 'sawtooth', 0.04, 880); tone(880, 0.45, 'sawtooth', 0.04, 520, 0.45); },
  roar: () => { tone(110, 0.6, 'sawtooth', 0.09, 60); tone(75, 0.6, 'square', 0.04, 50); noise(0.5, 0.08, 400); },
  podLand: () => { noise(0.3, 0.25, 2500); tone(140, 0.35, 'sine', 0.2, 40, 0.05); noise(0.4, 0.3, 350, 0.05); },
  engine: () => { tone(55, 0.6, 'sawtooth', 0.06, 70); tone(110, 0.6, 'square', 0.02, 130); },
  heli: () => { for (let i = 0; i < 8; i++) noise(0.05, 0.18, 300, i * 0.11); },
  radio: () => { noise(0.25, 0.08, 3500); tone(900, 0.06, 'square', 0.03, null, 0.25); },
  victory: () => arp([392, 523, 659, 784, 659, 1047], 0.12, 'square', 0.07),
  defeat: () => arp([440, 392, 330, 262], 0.18, 'triangle', 0.08),
};

/** Reproduce un efecto de sonido por nombre. */
export function sfx(name) {
  if (!soundOn || !actx || !SFX[name]) return;
  const now = performance.now();
  if (now - (lastPlayed[name] || 0) < 70) return;
  lastPlayed[name] = now;
  try {
    SFX[name]();
  } catch (e) {
    /* el audio nunca debe romper el juego */
  }
}

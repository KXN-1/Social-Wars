// audio.js — Efectos de sonido sintetizados con Web Audio API (sin archivos externos).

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

const SFX = {
  click: () => tone(660, 0.06, 'square', 0.04),
  coin: () => { tone(988, 0.08, 'square', 0.05); tone(1319, 0.14, 'square', 0.05, null, 0.07); },
  build: () => { noise(0.1, 0.25, 900); noise(0.1, 0.2, 900, 0.15); },
  complete: () => arp([523, 659, 784, 1047], 0.08),
  levelup: () => arp([523, 659, 784, 1047, 1319, 1568], 0.09, 'square', 0.07),
  error: () => tone(170, 0.2, 'sawtooth', 0.06, 110),
  train: () => tone(440, 0.1, 'triangle', 0.07, 660),
  deploy: () => tone(330, 0.07, 'square', 0.04, 220),
  hit: () => noise(0.06, 0.12, 2500),
  arrow: () => tone(1400, 0.08, 'triangle', 0.03, 500),
  magic: () => tone(500, 0.25, 'sine', 0.06, 1500),
  boom: () => { noise(0.45, 0.35, 500); tone(110, 0.35, 'sine', 0.15, 40); },
  victory: () => arp([392, 523, 659, 784, 659, 1047], 0.12, 'square', 0.07),
  defeat: () => arp([440, 392, 330, 262], 0.18, 'triangle', 0.08),
};

/** Reproduce un efecto de sonido por nombre. */
export function sfx(name) {
  if (!soundOn || !actx || !SFX[name]) return;
  const now = performance.now();
  if (now - (lastPlayed[name] || 0) < 60) return;
  lastPlayed[name] = now;
  try {
    SFX[name]();
  } catch (e) {
    /* el audio nunca debe romper el juego */
  }
}

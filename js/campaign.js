// campaign.js — Campaña PvE: estado de los capítulos, mapa del archipiélago dibujado por código y diálogos.
import { CAMPAIGN, CHARACTERS } from './data.js';
import { state } from './state.js';
import { characterPortrait } from './render/icons.js';
import { makeDomCanvas, valueNoise, fbm } from './render/textures.js';
import { PAL } from './render/palette.js';
import { qs } from './utils.js';
import { sfx } from './audio.js';

/** Posición (0–1) de cada campamento en el mapa de campaña. */
export const NODE_POS = [
  [0.12, 0.78], [0.24, 0.62], [0.2, 0.4], [0.34, 0.26], [0.48, 0.42],
  [0.56, 0.66], [0.68, 0.5], [0.74, 0.28], [0.86, 0.44], [0.88, 0.16],
];

/** 'done' | 'open' | 'locked' */
export function chapterStatus(i) {
  if (i < state.campaignDone) return 'done';
  return i === state.campaignDone ? 'open' : 'locked';
}

let mapURL = null;

/** Imagen del archipiélago con la ruta de la campaña (se genera una vez). */
export function campaignMapURL() {
  if (mapURL) return mapURL;
  const W = 560, H = 300, c = makeDomCanvas(W, H), g = c.getContext('2d');
  const nz = valueNoise(4242);
  const img = g.createImageData(W, H);
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      const n = fbm(nz, x / 70, y / 70, 4);
      // Más tierra cerca de la ruta
      let near = 0;
      for (const [px, py] of NODE_POS) near = Math.max(near, 1 - Math.hypot(x / W - px, (y / H - py) * 0.55) * 5);
      const v = n * 0.75 + near * 0.45;
      const i = (y * W + x) * 4;
      const col = v > 0.62 ? [121, 180, 74] : v > 0.58 ? [236, 217, 160] : v > 0.5 ? [72, 160, 220] : [44, 112, 180];
      const shadeK = v > 0.62 ? 1 - (v - 0.62) * 0.6 : 1;
      img.data[i] = col[0] * shadeK; img.data[i + 1] = col[1] * shadeK; img.data[i + 2] = col[2] * shadeK; img.data[i + 3] = 255;
    }
  }
  g.putImageData(img, 0, 0);
  g.setLineDash([6, 6]); g.strokeStyle = 'rgba(255,255,255,0.85)'; g.lineWidth = 3;
  g.beginPath();
  NODE_POS.forEach(([x, y], i) => (i ? g.lineTo(x * W, y * H) : g.moveTo(x * W, y * H)));
  g.stroke(); g.setLineDash([]);
  g.strokeStyle = 'rgba(120,40,90,0.5)'; g.lineWidth = 2;
  for (let i = 0; i < 14; i++) { const x = (i * 97) % W, y = (i * 53) % H; g.beginPath(); g.arc(x, y, 2, 0, Math.PI * 2); g.stroke(); }
  mapURL = c.toDataURL();
  void PAL;
  return mapURL;
}

// ================= DIÁLOGOS =================

let queue = null;

/** Muestra una conversación línea a línea. onDone se llama al terminar. */
export function playDialogue(lines, onDone) {
  queue = { lines, i: 0, onDone };
  qs('#dialog').classList.remove('hidden');
  showLine();
}

function showLine() {
  const [who, text] = queue.lines[queue.i];
  const ch = CHARACTERS[who];
  const box = qs('#dialog');
  box.className = `dialog side-${ch.side}`;
  box.innerHTML = `
    <img class="portrait" src="${characterPortrait(who)}" alt="">
    <div class="bubble"><b>${ch.name}</b><p>${text}</p>
      <button class="btn ok" data-act="dialogNext">${queue.i < queue.lines.length - 1 ? 'Siguiente' : 'Entendido'}</button></div>`;
  sfx(who === 'titan' ? 'radio' : 'click');
}

/** Avanza el diálogo (lo llama el botón). */
export function nextDialogue() {
  if (!queue) return;
  queue.i++;
  if (queue.i < queue.lines.length) return showLine();
  const done = queue.onDone;
  queue = null;
  qs('#dialog').classList.add('hidden');
  done?.();
}

export const dialogueOpen = () => !!queue;

/** Número de capítulos. */
export const chapterCount = () => CAMPAIGN.length;

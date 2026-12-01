// render/isometric.js — Proyección isométrica 2:1, cámara (arrastre, zoom, límites suaves) y sacudida de pantalla.
import { CONFIG } from '../data.js';
import { clamp } from '../utils.js';

export const TILE_W = CONFIG.tileW;
export const TILE_H = CONFIG.tileH;

/** Tamaño del lienzo en píxeles CSS. */
export const view = { w: 800, h: 600, dpr: 1 };

/** Cámara: (x, y) es el punto del mundo en el centro de la pantalla. shake = intensidad de sacudida. */
export const camera = { x: 0, y: (CONFIG.gridSize * TILE_H) / 2, zoom: 1, shake: 0, dragging: false };

/** Esquina superior (en el mundo) de la casilla (gx, gy). Acepta decimales. */
export function gridToWorld(gx, gy) {
  return { x: ((gx - gy) * TILE_W) / 2, y: ((gx + gy) * TILE_H) / 2 };
}

export function worldToGrid(wx, wy) {
  const a = wx / (TILE_W / 2), b = wy / (TILE_H / 2);
  return { x: (a + b) / 2, y: (b - a) / 2 };
}

export function screenToWorld(sx, sy) {
  return { x: (sx - view.w / 2) / camera.zoom + camera.x, y: (sy - view.h / 2) / camera.zoom + camera.y };
}

export function worldToScreen(wx, wy) {
  return { x: (wx - camera.x) * camera.zoom + view.w / 2, y: (wy - camera.y) * camera.zoom + view.h / 2 };
}

export function screenToGrid(sx, sy) {
  const w = screenToWorld(sx, sy);
  return worldToGrid(w.x, w.y);
}

export function gridToScreen(gx, gy) {
  const w = gridToWorld(gx, gy);
  return worldToScreen(w.x, w.y);
}

/** Casilla entera en el centro de la pantalla. */
export function centerTile() {
  const g = worldToGrid(camera.x, camera.y);
  return { x: Math.floor(g.x), y: Math.floor(g.y) };
}

export function centerOn(gx, gy) {
  const w = gridToWorld(gx, gy);
  camera.x = w.x;
  camera.y = w.y;
}

/** Rectángulo permitido para el centro de la cámara (base + algo de terreno decorativo). */
function cameraBounds() {
  const n = CONFIG.gridSize, m = 4;
  return {
    minX: (-(n + m) * TILE_W) / 2, maxX: ((n + m) * TILE_W) / 2,
    minY: (-m * TILE_H), maxY: ((n + m) * TILE_H),
  };
}

/** Límite duro (zoom y margen máximo de arrastre). */
export function clampCamera() {
  camera.zoom = clamp(camera.zoom, 0.35, 2.2);
  const b = cameraBounds(), over = 200 / camera.zoom;
  camera.x = clamp(camera.x, b.minX - over, b.maxX + over);
  camera.y = clamp(camera.y, b.minY - over, b.maxY + over);
}

/** Límites suaves: si la cámara se pasa del borde, vuelve con suavidad (llamar cada frame). */
export function settleCamera(dt) {
  if (camera.dragging) return;
  const b = cameraBounds();
  const k = Math.min(1, dt * 8);
  camera.x += (clamp(camera.x, b.minX, b.maxX) - camera.x) * k;
  camera.y += (clamp(camera.y, b.minY, b.maxY) - camera.y) * k;
  camera.shake = Math.max(0, camera.shake - dt * 30);
}

/** Añade sacudida de cámara (golpes grandes, explosiones, aterrizajes). */
export function addShake(amount) {
  camera.shake = Math.min(14, camera.shake + amount);
}

/** Desplazamiento actual por sacudida, en píxeles de pantalla. */
export function shakeOffset() {
  if (camera.shake <= 0.05) return { x: 0, y: 0 };
  const t = performance.now() / 16;
  return { x: Math.sin(t * 1.7) * camera.shake, y: Math.cos(t * 2.3) * camera.shake * 0.7 };
}

export function resizeView(canvas) {
  view.dpr = Math.min(window.devicePixelRatio || 1, 2);
  view.w = window.innerWidth;
  view.h = window.innerHeight;
  canvas.width = Math.floor(view.w * view.dpr);
  canvas.height = Math.floor(view.h * view.dpr);
  canvas.style.width = view.w + 'px';
  canvas.style.height = view.h + 'px';
}

export function defaultZoom() {
  return clamp(Math.min(view.w / 900, view.h / 560), 0.5, 1.2);
}

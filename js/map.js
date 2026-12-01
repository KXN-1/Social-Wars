// map.js — Cuadrícula isométrica, cámara, conversión de coordenadas y reglas de colocación.
import { CONFIG, BUILDINGS } from './data.js';
import { clamp } from './utils.js';

export const TILE_W = CONFIG.tileW;
export const TILE_H = CONFIG.tileH;

/** Tamaño del lienzo en píxeles CSS. */
export const view = { w: 800, h: 600, dpr: 1 };

/** Cámara: (x, y) es el punto del mundo que queda en el centro de la pantalla. */
export const camera = { x: 0, y: (CONFIG.gridSize * TILE_H) / 2, zoom: 1 };

/** Esquina superior (en el mundo) de la casilla (gx, gy). Acepta decimales. */
export function gridToWorld(gx, gy) {
  return { x: ((gx - gy) * TILE_W) / 2, y: ((gx + gy) * TILE_H) / 2 };
}

/** Inversa de gridToWorld. */
export function worldToGrid(wx, wy) {
  const a = wx / (TILE_W / 2);
  const b = wy / (TILE_H / 2);
  return { x: (a + b) / 2, y: (b - a) / 2 };
}

/** Pantalla -> mundo. */
export function screenToWorld(sx, sy) {
  return {
    x: (sx - view.w / 2) / camera.zoom + camera.x,
    y: (sy - view.h / 2) / camera.zoom + camera.y,
  };
}

/** Mundo -> pantalla. */
export function worldToScreen(wx, wy) {
  return {
    x: (wx - camera.x) * camera.zoom + view.w / 2,
    y: (wy - camera.y) * camera.zoom + view.h / 2,
  };
}

/** Pantalla -> casilla (con decimales). */
export function screenToGrid(sx, sy) {
  const w = screenToWorld(sx, sy);
  return worldToGrid(w.x, w.y);
}

/** Centro de una casilla/edificio en pantalla. */
export function gridToScreen(gx, gy) {
  const w = gridToWorld(gx, gy);
  return worldToScreen(w.x, w.y);
}

export const sizeOf = (type) => BUILDINGS[type].size;

/** ¿Cabe un edificio de tamaño s con origen en (x, y) dentro del mapa? */
export const inBounds = (x, y, s) => x >= 0 && y >= 0 && x + s <= CONFIG.gridSize && y + s <= CONFIG.gridSize;

/** ¿Se solapan dos rectángulos de casillas? */
function rectOverlap(ax, ay, as, bx, by, bs) {
  return ax < bx + bs && bx < ax + as && ay < by + bs && by < ay + as;
}

/** ¿Se puede colocar "type" en (x, y)? ignoreId permite mover un edificio sobre sí mismo. */
export function canPlace(list, type, x, y, ignoreId = null) {
  const s = sizeOf(type);
  if (!inBounds(x, y, s)) return false;
  return !list.some((b) => b.id !== ignoreId && b.alive !== false
    && rectOverlap(x, y, s, b.x, b.y, sizeOf(b.type)));
}

/** Busca un hueco libre empezando en (cx, cy) y avanzando en espiral. */
export function findFreeSpot(list, type, cx, cy) {
  const s = sizeOf(type);
  const sx = Math.round(cx - s / 2), sy = Math.round(cy - s / 2);
  for (let r = 0; r < CONFIG.gridSize; r++) {
    for (let dx = -r; dx <= r; dx++) {
      for (let dy = -r; dy <= r; dy++) {
        if (Math.max(Math.abs(dx), Math.abs(dy)) !== r) continue;
        if (canPlace(list, type, sx + dx, sy + dy)) return { x: sx + dx, y: sy + dy };
      }
    }
  }
  return null;
}

/** Casilla (entera) que hay en el centro de la pantalla. */
export function centerTile() {
  const g = worldToGrid(camera.x, camera.y);
  return { x: Math.floor(g.x), y: Math.floor(g.y) };
}

/** Centra la cámara en una casilla. */
export function centerOn(gx, gy) {
  const w = gridToWorld(gx, gy);
  camera.x = w.x;
  camera.y = w.y;
}

/** Mantiene la cámara dentro de límites razonables. */
export function clampCamera() {
  const n = CONFIG.gridSize;
  camera.zoom = clamp(camera.zoom, 0.35, 2.2);
  camera.x = clamp(camera.x, (-n * TILE_W) / 2, (n * TILE_W) / 2);
  camera.y = clamp(camera.y, 0, n * TILE_H);
}

/** Ajusta el canvas al tamaño de la ventana teniendo en cuenta la densidad de píxeles. */
export function resizeView(canvas) {
  view.dpr = Math.min(window.devicePixelRatio || 1, 2);
  view.w = window.innerWidth;
  view.h = window.innerHeight;
  canvas.width = Math.floor(view.w * view.dpr);
  canvas.height = Math.floor(view.h * view.dpr);
  canvas.style.width = view.w + 'px';
  canvas.style.height = view.h + 'px';
}

/** Zoom inicial cómodo según el tamaño de pantalla. */
export function defaultZoom() {
  return clamp(Math.min(view.w / 1000, view.h / 600), 0.45, 1.1);
}

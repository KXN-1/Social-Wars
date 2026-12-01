// map.js — Reglas de la cuadrícula: tamaños, solapes, parcelas bloqueadas y búsqueda de huecos.
import { CONFIG, BUILDINGS, parcelCost } from './data.js';
import { state, parcelIndex, pay, incStat } from './state.js';
import { emit } from './utils.js';

export const sizeOf = (type) => BUILDINGS[type].size;

export const inBounds = (x, y, s) => x >= 0 && y >= 0 && x + s <= CONFIG.gridSize && y + s <= CONFIG.gridSize;

function rectOverlap(ax, ay, as, bx, by, bs) {
  return ax < bx + bs && bx < ax + as && ay < by + bs && by < ay + as;
}

/** ¿Están todas las casillas del rectángulo en parcelas despejadas? */
export function rectUnlocked(x, y, s) {
  for (let i = x; i < x + s; i++) {
    for (let j = y; j < y + s; j++) if (!state.parcels[parcelIndex(i, j)]) return false;
  }
  return true;
}

/**
 * ¿Se puede colocar "type" en (x, y)? ignoreId permite mover un edificio sobre sí mismo.
 * checkParcels = true en la base del jugador (las bases enemigas no tienen parcelas).
 */
export function canPlace(list, type, x, y, ignoreId = null, checkParcels = false) {
  const s = sizeOf(type);
  if (!inBounds(x, y, s)) return false;
  if (checkParcels && !rectUnlocked(x, y, s)) return false;
  return !list.some((b) => b.id !== ignoreId && b.alive !== false && rectOverlap(x, y, s, b.x, b.y, sizeOf(b.type)));
}

/** Busca un hueco libre en espiral desde (cx, cy). */
export function findFreeSpot(list, type, cx, cy, checkParcels = false) {
  const s = sizeOf(type);
  const sx = Math.round(cx - s / 2), sy = Math.round(cy - s / 2);
  for (let r = 0; r < CONFIG.gridSize; r++) {
    for (let dx = -r; dx <= r; dx++) {
      for (let dy = -r; dy <= r; dy++) {
        if (Math.max(Math.abs(dx), Math.abs(dy)) !== r) continue;
        if (canPlace(list, type, sx + dx, sy + dy, null, checkParcels)) return { x: sx + dx, y: sy + dy };
      }
    }
  }
  return null;
}

// ================= PARCELAS =================

export const unlockedCount = () => state.parcels.filter(Boolean).length;

/** Coste de la próxima parcela. */
export const nextParcelCost = () => parcelCost(unlockedCount());

/** Esquina superior izquierda (en casillas) de una parcela. */
export function parcelOrigin(i) {
  return { x: (i % 3) * CONFIG.parcelSize, y: Math.floor(i / 3) * CONFIG.parcelSize };
}

/** Una parcela se puede despejar si está bloqueada y toca a una despejada. */
export function parcelUnlockable(i) {
  if (state.parcels[i]) return false;
  const px = i % 3, py = Math.floor(i / 3);
  return [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => {
    const nx = px + dx, ny = py + dy;
    return nx >= 0 && ny >= 0 && nx < 3 && ny < 3 && state.parcels[ny * 3 + nx];
  });
}

/** Despeja una parcela pagando recursos. Devuelve error o null. */
export function unlockParcel(i) {
  if (!parcelUnlockable(i)) return 'Primero despeja una parcela vecina';
  if (!pay(nextParcelCost())) return 'Recursos insuficientes';
  state.parcels[i] = true;
  incStat('parcels');
  emit('parcelUnlocked', i);
  emit('buildings');
  return null;
}

/** Parcela bloqueada que contiene la casilla (x, y), o -1. */
export function lockedParcelAt(x, y) {
  if (x < 0 || y < 0 || x >= CONFIG.gridSize || y >= CONFIG.gridSize) return -1;
  const i = parcelIndex(Math.floor(x), Math.floor(y));
  return state.parcels[i] ? -1 : i;
}

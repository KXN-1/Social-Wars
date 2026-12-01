// input.js — Entrada unificada ratón/táctil: tocar, arrastrar, desplazar la cámara y zoom (rueda o pellizco).
import { camera, screenToWorld, clampCamera } from './render/isometric.js';

const TAP_SLOP = 8;           // píxeles que se puede mover el dedo y seguir contando como "toque"
const pointers = new Map();   // punteros activos: id -> {x, y}
let press = null;             // pulsación en curso
let pinch = null;             // gesto de pellizco en curso

/**
 * Engancha los eventos al canvas.
 * handlers: { onTap(x,y), onDragStart(x,y) -> bool, onDrag(x,y), onDragEnd(x,y), onFirstInput() }
 * Si onDragStart devuelve true, el arrastre es del juego (mover edificio); si no, se desplaza la cámara.
 */
export function initInput(canvas, handlers) {
  canvas.style.touchAction = 'none';
  canvas.addEventListener('pointerdown', (e) => onDown(e, canvas, handlers));
  canvas.addEventListener('pointermove', (e) => onMove(e, handlers));
  canvas.addEventListener('pointerup', (e) => onUp(e, handlers));
  canvas.addEventListener('pointercancel', (e) => { pointers.delete(e.pointerId); press = null; pinch = null; camera.dragging = false; });
  canvas.addEventListener('wheel', onWheel, { passive: false });
}

function onDown(e, canvas, handlers) {
  handlers.onFirstInput?.();
  canvas.setPointerCapture?.(e.pointerId);
  pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
  if (pointers.size === 1) {
    press = { x: e.clientX, y: e.clientY, lastX: e.clientX, lastY: e.clientY, moved: false, custom: false };
    camera.dragging = true;
  } else if (pointers.size === 2) {
    // Empieza un pellizco: se cancela el toque/arrastre
    const [a, b] = [...pointers.values()];
    pinch = { d: Math.hypot(a.x - b.x, a.y - b.y), zoom: camera.zoom };
    press = null;
  }
}

function onMove(e, handlers) {
  if (!pointers.has(e.pointerId)) return;
  pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
  if (pinch && pointers.size >= 2) {
    const [a, b] = [...pointers.values()];
    const d = Math.hypot(a.x - b.x, a.y - b.y);
    zoomAt((a.x + b.x) / 2, (a.y + b.y) / 2, (pinch.zoom * d) / pinch.d);
    return;
  }
  if (!press) return;
  if (!press.moved && Math.hypot(e.clientX - press.x, e.clientY - press.y) > TAP_SLOP) {
    press.moved = true;
    press.custom = !!handlers.onDragStart?.(press.x, press.y);
  }
  if (press.moved) {
    if (press.custom) handlers.onDrag?.(e.clientX, e.clientY);
    else {
      camera.x -= (e.clientX - press.lastX) / camera.zoom;
      camera.y -= (e.clientY - press.lastY) / camera.zoom;
      clampCamera();
    }
  }
  press.lastX = e.clientX;
  press.lastY = e.clientY;
}

function onUp(e, handlers) {
  pointers.delete(e.pointerId);
  if (pointers.size < 2) pinch = null;
  if (pointers.size === 0) camera.dragging = false;
  if (!press) return;
  if (!press.moved) handlers.onTap?.(e.clientX, e.clientY);
  else if (press.custom) handlers.onDragEnd?.(e.clientX, e.clientY);
  press = null;
}

function onWheel(e) {
  e.preventDefault();
  zoomAt(e.clientX, e.clientY, camera.zoom * (e.deltaY < 0 ? 1.1 : 0.9));
}

/** Cambia el zoom manteniendo fijo el punto de pantalla (sx, sy). */
function zoomAt(sx, sy, newZoom) {
  const before = screenToWorld(sx, sy);
  camera.zoom = newZoom;
  clampCamera();
  const after = screenToWorld(sx, sy);
  camera.x += before.x - after.x;
  camera.y += before.y - after.y;
  clampCamera();
}

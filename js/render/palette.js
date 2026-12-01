// render/palette.js — Paleta limitada (24 colores base) y reglas de estilo del arte por código.
// Estilo: cartoon colorido, contorno oscuro grueso, luz desde arriba-izquierda (cara izquierda clara,
// cara derecha oscura) y sombra proyectada suave. Las variantes claras/oscuras se derivan con shade().
import { shade } from '../utils.js';

export const PAL = {
  outline: '#22201c', black: '#2c2c31', white: '#f2f2ea',
  grass: '#79c043', grassDark: '#5a9e34', forest: '#2f7a3b',
  dirt: '#b48a57', sand: '#ecd9a0', rock: '#8e8a84',
  water: '#3d9be0', waterDeep: '#2a6fb5', asphalt: '#53575d',
  concrete: '#cfcac0', metal: '#8ea2ad', metalDark: '#56656e',
  olive: '#6e8a3a', camo: '#4f6b2c', glass: '#86dcf5',
  blue: '#3a7bd5', red: '#d9442e', orange: '#f28b25', yellow: '#f5c542',
  enemy: '#7b2d5c', flesh: '#9fc04a',
};

/** Grosor del contorno en píxeles de mundo (con zoom 1). */
export const OUTLINE_W = 2.5;

/** Colores de las tres caras de un volumen a partir de un color base (luz arriba-izquierda). */
export function faceColors(base) {
  return { top: shade(base, 0.18), left: shade(base, 0.02), right: shade(base, -0.28) };
}

/** Materiales por facción: el jugador usa concreto y verde oliva; los invasores, metal oscuro y morado. */
export const FACTIONS = {
  ally: { wall: PAL.concrete, trim: PAL.olive, roof: PAL.olive, accent: PAL.blue, light: '#ffe58a', glass: PAL.glass },
  enemy: { wall: PAL.metalDark, trim: PAL.black, roof: PAL.enemy, accent: PAL.red, light: '#ff5a7a', glass: '#c46bd6' },
};

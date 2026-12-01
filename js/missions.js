// missions.js — Misiones/logros con recompensa en créditos y tutorial guiado de 5 pasos.
import { MISSIONS, TUTORIAL_STEPS } from './data.js';
import { state, statValue } from './state.js';
import { emit } from './utils.js';

/** Progreso de una misión. */
export function missionStatus(m) {
  const v = statValue(m.stat);
  return { value: Math.min(v, m.target), target: m.target, done: v >= m.target, claimed: !!state.claimed[m.id] };
}

/** Cobra la recompensa de una misión completada. */
export function claimMission(id) {
  const m = MISSIONS.find((x) => x.id === id);
  if (!m) return false;
  const st = missionStatus(m);
  if (!st.done || st.claimed) return false;
  state.claimed[id] = true;
  state.res.credits += m.credits;
  emit('res');
  emit('missions');
  return true;
}

/** Misiones completadas sin cobrar (para el aviso del botón). */
export const claimableCount = () =>
  MISSIONS.filter((m) => { const s = missionStatus(m); return s.done && !s.claimed; }).length;

/** Paso actual del tutorial, o null si ya terminó. */
export function currentTutorial() {
  if (state.tutorial.done) return null;
  return TUTORIAL_STEPS[state.tutorial.step] || null;
}

/** Avanza el tutorial si se cumplió el objetivo del paso actual. */
export function checkTutorial() {
  const s = currentTutorial();
  if (!s || statValue(s.stat) < s.target) return;
  state.tutorial.step++;
  if (state.tutorial.step >= TUTORIAL_STEPS.length) {
    state.tutorial.done = true;
    if (!state.tutorial.rewarded) {
      state.tutorial.rewarded = true; // la recompensa solo se da una vez
      state.res.credits += 10;
      emit('toast', '¡Tutorial completado! +10 créditos');
      emit('res');
    }
  }
  emit('tutorial');
}

/** Salta el tutorial. */
export function skipTutorial() {
  state.tutorial.done = true;
  emit('tutorial');
}

/** Vuelve a empezar el tutorial (desde Ajustes). */
export function restartTutorial() {
  state.tutorial = { step: 0, done: false, rewarded: !!state.tutorial.rewarded };
  emit('tutorial');
}

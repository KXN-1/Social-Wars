// ui.js — HUD, avisos, ventana modal, panel del edificio seleccionado, tutorial, HUD de batalla y animaciones DOM.
import { RESOURCES, BUILDINGS, TROOPS, TUTORIAL_STEPS, xpForLevel, scaledCost, productionPerHour, gemsForMs, buildingCapacity,
} from './data.js';
import { state, session, capacity, armyHousing, armyCapacity } from './state.js';
import { fmt, fmtTime, el, qs } from './utils.js';
import { sfx } from './audio.js';
import { claimableCount, currentTutorial } from './missions.js';
import { getBuilding, checkUpgrade, sellValue, bufferMax } from './buildings.js';
import { battle, destructionPct } from './combat.js';

// ================= ACCIONES (delegación de clics) =================
const uiActions = {};

/** Registra acciones: los elementos con data-act="nombre" llaman a uiActions[nombre](dataset). */
export function registerActions(map) {
  Object.assign(uiActions, map);
}

document.addEventListener('click', (e) => {
  const t = e.target.closest('[data-act]');
  if (!t) return;
  const fn = uiActions[t.dataset.act];
  if (!fn) return;
  sfx('click');
  fn(t.dataset, t);
});

/** Tres estrellas: las conseguidas brillan y las que faltan se ven apagadas. */
export const starsHtml = (n) => [0, 1, 2].map((i) => `<span class="${i < n ? 'star-on' : 'star-off'}">★</span>`).join('');

/** HTML de un coste, marcando en rojo lo que falta. */
export function costHtml(cost) {
  return Object.entries(cost)
    .map(([r, v]) => `<span class="cost ${(state.res[r] || 0) < v ? 'lack' : ''}">${RESOURCES[r].icon}${fmt(v)}</span>`)
    .join(' ');
}

// ================= HUD SUPERIOR =================

/** Crea los elementos del HUD superior. */
export function initHud() {
  const res = ['gold', 'food', 'wood'].map((r) => `
    <div class="chip res" id="chip-${r}">
      <span class="ico">${RESOURCES[r].icon}</span>
      <div class="val"><b id="val-${r}">0</b><div class="cap"><i id="cap-${r}" style="background:${RESOURCES[r].color}"></i></div></div>
    </div>`).join('');
  qs('#hud').innerHTML = `
    <div class="chip lvl" id="chip-level" title="Nivel y experiencia">
      <span class="star">⭐<b id="val-level">1</b></span>
      <div class="val"><small id="val-xp">0/100 XP</small><div class="cap"><i id="cap-xp" style="background:#ffd54f"></i></div></div>
    </div>
    ${res}
    <div class="chip" id="chip-gems"><span class="ico">💎</span><b id="val-gems">0</b></div>
    <div class="chip small" id="chip-trophies" title="Trofeos"><span class="ico">🏆</span><b id="val-trophies">0</b></div>
    <div class="chip small" id="chip-army" title="Ejército"><span class="ico">⚔️</span><b id="val-army">0</b></div>`;
}

/** Actualiza los valores del HUD. */
export function updateHud() {
  for (const r of ['gold', 'food', 'wood']) {
    const cap = capacity(r);
    qs(`#val-${r}`).textContent = fmt(state.res[r]);
    qs(`#cap-${r}`).style.width = Math.min(100, (state.res[r] / cap) * 100) + '%';
    qs(`#chip-${r}`).title = `${RESOURCES[r].name}: ${fmt(state.res[r])} / ${fmt(cap)}`;
  }
  const p = state.player;
  qs('#val-gems').textContent = fmt(state.res.gems);
  qs('#val-level').textContent = p.level;
  qs('#val-xp').textContent = `${fmt(p.xp)}/${fmt(xpForLevel(p.level))} XP`;
  qs('#cap-xp').style.width = (p.xp / xpForLevel(p.level)) * 100 + '%';
  qs('#val-trophies').textContent = p.trophies;
  qs('#val-army').textContent = `${armyHousing()}/${armyCapacity()}`;
  const n = claimableCount();
  const badge = qs('#missionBadge');
  badge.textContent = n;
  badge.classList.toggle('hidden', n === 0);
}

// ================= AVISOS Y ANIMACIONES =================

/** Muestra un aviso breve. kind: 'info' | 'error' | 'good' */
export function toast(msg, kind = 'info') {
  const t = el('div', 'toast ' + kind, msg);
  qs('#toasts').appendChild(t);
  if (kind === 'error') sfx('error');
  setTimeout(() => t.classList.add('out'), 2200);
  setTimeout(() => t.remove(), 2700);
}

/** Texto flotante que sube y se desvanece. */
export function floatText(text, sx, sy, color = '#fff') {
  const f = el('div', 'float-text', text);
  f.style.left = sx + 'px';
  f.style.top = sy + 'px';
  f.style.color = color;
  document.body.appendChild(f);
  f.animate([{ transform: 'translate(-50%,0)', opacity: 1 }, { transform: 'translate(-50%,-60px)', opacity: 0 }],
    { duration: 1200, easing: 'ease-out' }).onfinish = () => f.remove();
}

/** Iconos de recurso que vuelan desde el edificio hasta el HUD. */
export function flyResource(res, amount, sx, sy) {
  const target = qs(`#chip-${res}`);
  if (!target) return;
  const tr = target.getBoundingClientRect();
  const n = Math.min(7, 2 + Math.floor(amount / 80));
  for (let i = 0; i < n; i++) {
    const s = el('div', 'fly', RESOURCES[res].icon);
    s.style.left = sx + 'px';
    s.style.top = sy + 'px';
    document.body.appendChild(s);
    const dx = tr.left + 16 - sx, dy = tr.top + 14 - sy, rx = (Math.random() - 0.5) * 70;
    s.animate([
      { transform: 'translate(-50%,-50%) scale(.5)', opacity: 0 },
      { transform: `translate(calc(-50% + ${rx}px), calc(-50% - 50px)) scale(1.2)`, opacity: 1, offset: 0.3 },
      { transform: `translate(calc(-50% + ${dx}px), calc(-50% + ${dy}px)) scale(.7)`, opacity: 0.9 },
    ], { duration: 850 + i * 70, easing: 'ease-in-out' }).onfinish = () => {
      s.remove();
      target.classList.add('bump');
      setTimeout(() => target.classList.remove('bump'), 180);
    };
  }
  floatText(`+${fmt(amount)} ${RESOURCES[res].icon}`, sx, sy - 20, '#fff');
}

/** Cartel grande en el centro (subida de nivel, etc.). */
export function showBanner(html) {
  const b = el('div', 'banner', html);
  document.body.appendChild(b);
  setTimeout(() => b.classList.add('out'), 1800);
  setTimeout(() => b.remove(), 2400);
}

// ================= VENTANA MODAL =================
let modalRender = null;

/** Abre la ventana modal. render() devuelve HTML y se vuelve a llamar con refreshModal(). */
export function openModal(title, render) {
  modalRender = render;
  qs('#modalTitle').innerHTML = title;
  qs('#modal').classList.remove('hidden');
  refreshModal();
  qs('#modalBody').scrollTop = 0;
}

/** Vuelve a dibujar el contenido de la modal conservando el scroll. */
export function refreshModal() {
  if (!modalRender) return;
  const body = qs('#modalBody');
  const top = body.scrollTop;
  body.innerHTML = modalRender();
  body.scrollTop = top;
}

export function closeModal() {
  modalRender = null;
  qs('#modal').classList.add('hidden');
}

export const modalOpen = () => !!modalRender;

// ================= PANEL DEL EDIFICIO SELECCIONADO =================

/** Línea de estado de un edificio (producción, capacidad, obras...). */
function statusLine(b) {
  const d = BUILDINGS[b.type];
  if (b.build) return `🔨 ${b.level === 0 ? 'Construyendo' : 'Mejorando a nivel ' + b.build.toLevel}… <b data-ends="${b.build.end}"></b>`;
  if (d.produces) {
    const r = RESOURCES[d.produces];
    return `${r.icon} ${fmt(productionPerHour(b.type, b.level))}/h · guardado ${fmt(b.stored)}/${fmt(bufferMax(b))}`;
  }
  if (d.capacity) return `📦 +${fmt(buildingCapacity(b.type, b.level))} de capacidad por recurso (total ${fmt(capacity('gold'))})`;
  if (b.type === 'barracks') return `⚔️ Ejército ${armyHousing()}/${armyCapacity()}`;
  return d.desc;
}

/** Dibuja (o esconde) el panel inferior del edificio seleccionado. */
export function renderSelPanel() {
  const panel = qs('#selPanel');
  const b = session.mode === 'home' ? getBuilding(session.selectedId) : null;
  if (!b) { panel.classList.add('hidden'); return; }
  const d = BUILDINGS[b.type];
  const upErr = checkUpgrade(b);
  const canUp = !d.decor && !b.build && b.level < 5;
  const btns = [];
  if (b.build) btns.push(`<button class="btn gem" data-act="speedUp">⚡ Acelerar 💎<span data-gems-ends="${b.build.end}"></span></button>`);
  if (canUp) btns.push(`<button class="btn ${upErr ? 'off' : 'ok'}" data-act="upgrade">⬆️ Mejorar ${costHtml(scaledCost(b.type, b.level + 1))}</button>`);
  if (b.type === 'barracks' && b.level > 0) btns.push('<button class="btn" data-act="openArmy">⚔️ Entrenar</button>');
  btns.push('<button class="btn" data-act="move">✋ Mover</button>');
  btns.push('<button class="btn" data-act="info">ℹ️ Info</button>');
  if (b.type !== 'townhall') btns.push(`<button class="btn danger" data-act="sell">💰 Vender ${costHtml(sellValue(b)).replace(/lack/g, '')}</button>`);
  panel.innerHTML = `
    <div class="sel-head"><span class="sel-ico">${d.icon || (d.decor === 'tree' ? '🌳' : d.decor === 'flowers' ? '🌷' : '🧱')}</span>
      <div><b>${d.name}</b> <small>${b.level ? 'Nivel ' + b.level : 'En construcción'}</small>
      <div class="sel-status">${statusLine(b)}</div>${canUp && upErr ? `<div class="sel-warn">${upErr}</div>` : ''}</div>
      <button class="x" data-act="deselect">✕</button></div>
    <div class="sel-actions">${btns.join('')}</div>`;
  panel.classList.remove('hidden');
}

// ================= BARRA DE COLOCACIÓN =================

/** Muestra u oculta la barra Confirmar/Cancelar al colocar o mover. */
export function renderPlaceBar() {
  const bar = qs('#placeBar');
  const g = session.ghost;
  if (!g || (session.mode !== 'place' && session.mode !== 'move')) { bar.classList.add('hidden'); return; }
  const d = BUILDINGS[g.type];
  bar.innerHTML = `<span>${session.mode === 'move' ? 'Mover' : 'Colocar'} <b>${d.name}</b>: toca o arrastra en el mapa</span>
    <button class="btn ok" data-act="confirmPlace" ${g.valid ? '' : 'disabled'}>✔ Confirmar</button>
    <button class="btn danger" data-act="cancelPlace">✖ Cancelar</button>`;
  bar.classList.remove('hidden');
}

// ================= TUTORIAL =================

/** Muestra el paso actual del tutorial y resalta el botón correspondiente. */
export function renderTutorial() {
  const box = qs('#tutorial');
  document.querySelectorAll('.pulse').forEach((e) => e.classList.remove('pulse'));
  const s = currentTutorial();
  if (!s || battle.active) { box.classList.add('hidden'); return; }
  box.innerHTML = `<div class="tut-step">Tutorial ${state.tutorial.step + 1}/${TUTORIAL_STEPS.length}</div>
    <b>${s.title}</b><p>${s.text}</p><button class="link" data-act="skipTutorial">Saltar tutorial</button>`;
  box.classList.remove('hidden');
  if (s.highlight) qs('#' + s.highlight)?.classList.add('pulse');
}

// ================= HUD DE BATALLA =================

/** Dibuja la barra de tropas y la cabecera durante un ataque. */
export function renderBattleHud() {
  const hud = qs('#battleHud');
  document.body.classList.toggle('in-battle', !!battle.active);
  if (!battle.active) { hud.classList.add('hidden'); return; }
  const troops = Object.keys(TROOPS).filter((t) => (battle.reserve[t] || 0) > 0 || battle.selected === t);
  hud.innerHTML = `
    <div class="b-top">
      <div><b>${battle.enemy.name}</b> <small>Nv ${battle.enemy.level}</small></div>
      <div class="b-stats"><span id="bTime">⏱ 3:00</span><span id="bPct">0%</span><span id="bStars">☆☆☆</span></div>
    </div>
    <div class="b-bottom">
      <div class="b-troops">${troops.map((t) => `
        <button class="troop ${battle.selected === t ? 'sel' : ''}" data-act="selectTroop" data-type="${t}" ${battle.reserve[t] ? '' : 'disabled'}>
          <span>${TROOPS[t].icon}</span><b>x${battle.reserve[t] || 0}</b></button>`).join('') || '<i>Sin tropas en reserva</i>'}
      </div>
      <button class="btn danger" data-act="endBattle">🏳️ Terminar</button>
    </div>`;
  hud.classList.remove('hidden');
  updateBattleHudLive();
}

/** Actualiza temporizador, % y estrellas (cada pocos frames). */
export function updateBattleHudLive() {
  if (!battle.active || !qs('#bTime')) return;
  const t = Math.max(0, Math.ceil(battle.timeLeft));
  const pct = Math.floor(destructionPct());
  const stars = (pct >= 50 ? 1 : 0) + (battle.thDown ? 1 : 0) + (pct >= 100 ? 1 : 0);
  qs('#bTime').textContent = `⏱ ${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')}`;
  qs('#bPct').textContent = `💥 ${pct}%`;
  qs('#bStars').innerHTML = starsHtml(stars);
}

// ================= TEMPORIZADORES EN TEXTO =================

/** Actualiza los contadores [data-ends] y costes en gemas [data-gems-ends]. */
export function updateTimers() {
  const now = Date.now();
  document.querySelectorAll('[data-ends]').forEach((e) => (e.textContent = fmtTime((+e.dataset.ends - now) / 1000)));
  document.querySelectorAll('[data-gems-ends]').forEach((e) => (e.textContent = gemsForMs(+e.dataset.gemsEnds - now)));
}

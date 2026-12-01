// ui.js — HUD militar, avisos, ventana modal, panel del edificio seleccionado, tutorial, HUD de batalla
// y animaciones DOM. Todos los iconos se dibujan por código (render/icons.js).
import { RESOURCES, BUILDINGS, TROOPS, TUTORIAL_STEPS, xpForLevel, scaledCost, creditsForMs, buildingCapacity } from './data.js';
import { state, session, capacity, armyHousing, armyCapacity } from './state.js';
import { fmt, fmtTime, el, qs } from './utils.js';
import { sfx } from './audio.js';
import { claimableCount, currentTutorial } from './missions.js';
import { getBuilding, checkUpgrade, sellValue, bufferMax, effectiveRate } from './buildings.js';
import { battle } from './combat-ai.js';
import { destructionPct } from './combat.js';
import { ic, iconURL, RES_ICON, costIcons, buildingPortrait, unitPortrait } from './render/icons.js';

// ================= ACCIONES (delegación de clics) =================
const uiActions = {};

/** Los elementos con data-act="nombre" llaman a uiActions[nombre](dataset, elemento). */
export function registerActions(map) {
  Object.assign(uiActions, map);
}

document.addEventListener('click', (e) => {
  const t = e.target.closest('[data-act]');
  if (!t || t.disabled) return;
  const fn = uiActions[t.dataset.act];
  if (!fn) return;
  sfx('click');
  t.classList.remove('press'); void t.offsetWidth; t.classList.add('press'); // rebote del botón
  fn(t.dataset, t);
});

export const costHtml = (cost) => costIcons(cost, state.res);

/** Tres estrellas: las conseguidas brillan y las que faltan se ven apagadas. */
export const starsHtml = (n) => [0, 1, 2].map((i) => `<span class="${i < n ? 'star-on' : 'star-off'}"><img src="${iconURL('xp')}" alt=""></span>`).join('');

// ================= HUD SUPERIOR =================

export function initHud() {
  const res = ['money', 'rations', 'metal'].map((r) => `
    <div class="chip res" id="chip-${r}">
      ${ic(RES_ICON[r], 22, 'ico')}
      <div class="val"><b id="val-${r}">0</b><div class="cap"><i id="cap-${r}" style="background:${RESOURCES[r].color}"></i></div></div>
    </div>`).join('');
  qs('#hud').innerHTML = `
    <div class="chip lvl" id="chip-level" title="Rango y experiencia">
      <span class="star">${ic('xp', 24)}<b id="val-level">1</b></span>
      <div class="val"><small id="val-xp">0/100 XP</small><div class="cap"><i id="cap-xp" style="background:#f5c542"></i></div></div>
    </div>
    ${res}
    <div class="chip" id="chip-credits">${ic('credits', 22, 'ico')}<b id="val-credits">0</b></div>
    <div class="chip small" id="chip-trophies" title="Medallas">${ic('trophy', 20, 'ico')}<b id="val-trophies">0</b></div>
    <div class="chip small" id="chip-army" title="Ejército">${ic('army', 20, 'ico')}<b id="val-army">0</b></div>`;
  qs('#modal .x').innerHTML = ic('close', 30);
  for (const [id, icon] of [['btnBuild', 'build'], ['btnArmy', 'army'], ['btnAttack', 'attack'], ['btnMissions', 'missions'], ['btnSettings', 'settings']]) {
    qs(`#${id} .nav-ic`).src = iconURL(icon);
  }
}

export function updateHud() {
  for (const r of ['money', 'rations', 'metal']) {
    const cap = capacity(r);
    qs(`#val-${r}`).textContent = fmt(state.res[r]);
    qs(`#cap-${r}`).style.width = Math.min(100, (state.res[r] / cap) * 100) + '%';
    qs(`#chip-${r}`).title = `${RESOURCES[r].name}: ${fmt(state.res[r])} / ${fmt(cap)}`;
  }
  const p = state.player;
  qs('#val-credits').textContent = fmt(state.res.credits);
  qs('#val-level').textContent = p.level;
  qs('#val-xp').textContent = `${fmt(p.xp)}/${fmt(xpForLevel(p.level))} XP`;
  qs('#cap-xp').style.width = (p.xp / xpForLevel(p.level)) * 100 + '%';
  qs('#val-trophies').textContent = p.trophies;
  qs('#val-army').textContent = `${armyHousing()}/${armyCapacity()}`;
  const n = claimableCount(), badge = qs('#missionBadge');
  badge.textContent = n;
  badge.classList.toggle('hidden', n === 0);
}

// ================= AVISOS Y ANIMACIONES =================

/** Aviso breve. kind: 'info' | 'error' | 'good'. icon: nombre de icono opcional. */
export function toast(msg, kind = 'info', icon = null) {
  const t = el('div', 'toast ' + kind, `${icon ? ic(icon, 18) : ''}<span>${msg}</span>`);
  qs('#toasts').appendChild(t);
  if (kind === 'error') sfx('error');
  setTimeout(() => t.classList.add('out'), 2200);
  setTimeout(() => t.remove(), 2700);
}

export function floatText(text, sx, sy, color = '#fff') {
  const f = el('div', 'float-text', text);
  f.style.left = sx + 'px'; f.style.top = sy + 'px'; f.style.color = color;
  document.body.appendChild(f);
  f.animate([{ transform: 'translate(-50%,0)', opacity: 1 }, { transform: 'translate(-50%,-60px)', opacity: 0 }], { duration: 1200, easing: 'ease-out' }).onfinish = () => f.remove();
}

/** Iconos de recurso que vuelan desde el edificio hasta la barra superior. */
export function flyResource(res, amount, sx, sy) {
  const target = qs(`#chip-${res}`);
  if (!target) return;
  const tr = target.getBoundingClientRect();
  const n = Math.min(7, 2 + Math.floor(amount / 80));
  for (let i = 0; i < n; i++) {
    const s = el('img', 'fly');
    s.src = iconURL(RES_ICON[res]);
    s.style.left = sx + 'px'; s.style.top = sy + 'px';
    document.body.appendChild(s);
    const dx = tr.left + 16 - sx, dy = tr.top + 14 - sy, rx = (Math.random() - 0.5) * 70;
    s.animate([
      { transform: 'translate(-50%,-50%) scale(.4)', opacity: 0 },
      { transform: `translate(calc(-50% + ${rx}px), calc(-50% - 50px)) scale(1.15)`, opacity: 1, offset: 0.3 },
      { transform: `translate(calc(-50% + ${dx}px), calc(-50% + ${dy}px)) scale(.6)`, opacity: 0.9 },
    ], { duration: 850 + i * 70, easing: 'ease-in-out' }).onfinish = () => {
      s.remove(); target.classList.add('bump'); setTimeout(() => target.classList.remove('bump'), 180);
    };
  }
  floatText(`+${fmt(amount)}`, sx, sy - 20, '#fff');
}

export function showBanner(html) {
  const b = el('div', 'banner', html);
  document.body.appendChild(b);
  setTimeout(() => b.classList.add('out'), 1800);
  setTimeout(() => b.remove(), 2400);
}

// ================= VENTANA MODAL =================
let modalRender = null;

export function openModal(title, render, icon = null) {
  modalRender = render;
  qs('#modalTitle').innerHTML = `${icon ? ic(icon, 26) : ''}${title}`;
  qs('#modal').classList.remove('hidden');
  refreshModal();
  qs('#modalBody').scrollTop = 0;
}

export function refreshModal() {
  if (!modalRender) return;
  const body = qs('#modalBody'), top = body.scrollTop;
  body.innerHTML = modalRender();
  body.scrollTop = top;
}

export function closeModal() {
  modalRender = null;
  qs('#modal').classList.add('hidden');
}

export const modalOpen = () => !!modalRender;

// ================= PANEL DEL EDIFICIO SELECCIONADO =================

function statusLine(b) {
  const d = BUILDINGS[b.type];
  if (b.build) return `${ic('timer', 15)} ${b.level === 0 ? 'Construyendo' : 'Mejorando a nivel ' + b.build.toLevel}… <b data-ends="${b.build.end}"></b>`;
  if (d.produces) return `${ic(RES_ICON[d.produces], 15)} ${fmt(effectiveRate(b))}/h · guardado ${fmt(b.stored)}/${fmt(bufferMax(b))}`;
  if (d.capacity) return `+${fmt(buildingCapacity(b.type, b.level))} de capacidad por recurso (total ${fmt(capacity('money'))})`;
  if (b.type === 'training') return `${ic('army', 15)} Ejército ${armyHousing()}/${armyCapacity()}`;
  return d.desc;
}

export function renderSelPanel() {
  const panel = qs('#selPanel');
  const b = session.mode === 'home' ? getBuilding(session.selectedId) : null;
  if (!b) { panel.classList.add('hidden'); return; }
  const d = BUILDINGS[b.type];
  const upErr = checkUpgrade(b);
  const canUp = !d.decor && !b.build && b.level < 5;
  const btns = [];
  if (b.build) btns.push(`<button class="btn gem" data-act="speedUp">${ic('bolt', 16)} Acelerar ${ic('credits', 15)}<span data-gems-ends="${b.build.end}"></span></button>`);
  if (canUp) btns.push(`<button class="btn ${upErr ? 'off' : 'ok'}" data-act="upgrade">${ic('up', 16)} Mejorar ${costHtml(scaledCost(b.type, b.level + 1))}</button>`);
  if ((b.type === 'training' || b.type === 'robotworks' || b.type === 'helipad') && b.level > 0) btns.push(`<button class="btn" data-act="openArmy">${ic('army', 16)} Entrenar</button>`);
  btns.push(`<button class="btn" data-act="move">${ic('move', 16)} Mover</button>`);
  btns.push(`<button class="btn" data-act="info">${ic('info', 16)} Info</button>`);
  if (b.type !== 'hq') btns.push(`<button class="btn danger" data-act="sell">${ic('sell', 16)} Vender ${costIcons(sellValue(b))}</button>`);
  panel.innerHTML = `
    <div class="sel-head"><img class="sel-ico" src="${buildingPortrait(b.type, Math.max(1, b.level))}" alt="">
      <div><b>${d.name}</b> <small>${b.level ? 'Nivel ' + b.level : 'En construcción'}</small>
      <div class="sel-status">${statusLine(b)}</div>${canUp && upErr ? `<div class="sel-warn">${upErr}</div>` : ''}</div>
      <button class="x" data-act="deselect">${ic('close', 26)}</button></div>
    <div class="sel-actions">${btns.join('')}</div>`;
  panel.classList.remove('hidden');
}

// ================= BARRA DE COLOCACIÓN =================

export function renderPlaceBar() {
  const bar = qs('#placeBar');
  const g = session.ghost;
  if (!g || (session.mode !== 'place' && session.mode !== 'move')) { bar.classList.add('hidden'); return; }
  bar.innerHTML = `<span>${session.mode === 'move' ? 'Mover' : 'Colocar'} <b>${BUILDINGS[g.type].name}</b>: toca o arrastra en el mapa</span>
    <button class="btn ok" data-act="confirmPlace" ${g.valid ? '' : 'disabled'}>${ic('check', 16)} Confirmar</button>
    <button class="btn danger" data-act="cancelPlace">${ic('close', 16)} Cancelar</button>`;
  bar.classList.remove('hidden');
}

// ================= TUTORIAL =================

export function renderTutorial() {
  const box = qs('#tutorial');
  document.querySelectorAll('.pulse').forEach((e) => e.classList.remove('pulse'));
  const s = currentTutorial();
  if (!s || battle.active) { box.classList.add('hidden'); return; }
  box.innerHTML = `<div class="tut-step">Orden ${state.tutorial.step + 1}/${TUTORIAL_STEPS.length}</div>
    <b>${s.title}</b><p>${s.text}</p><button class="link" data-act="skipTutorial">Saltar tutorial</button>`;
  box.classList.remove('hidden');
  if (s.highlight) qs('#' + s.highlight)?.classList.add('pulse');
}

// ================= HUD DE BATALLA =================

export function renderBattleHud() {
  const hud = qs('#battleHud');
  document.body.classList.toggle('in-battle', !!battle.active);
  if (!battle.active) { hud.classList.add('hidden'); return; }
  const troops = Object.keys(TROOPS).filter((t) => (battle.reserve[t] || 0) > 0 || battle.selected === t);
  hud.innerHTML = `
    <div class="b-top">
      <div><b>${battle.enemy.name}</b> <small>Nivel ${battle.enemy.level}</small></div>
      <div class="b-stats"><span id="bTime"></span><span id="bPct"></span><span id="bStars" class="stars"></span></div>
      <div class="b-wave"><span id="bWave"></span> · ${ic('alien', 15)} <span id="bAlive"></span></div>
      <div id="bBoss" class="boss hidden"><small>TITÁN MECÁNICO</small><div class="boss-bar"><i id="bBossBar"></i></div></div>
    </div>
    <div class="b-bottom">
      <div class="b-troops">${troops.map((t) => `
        <button class="troop ${battle.selected === t && !session.airstrikeArmed ? 'sel' : ''}" data-act="selectTroop" data-type="${t}" ${battle.reserve[t] ? '' : 'disabled'}>
          <img src="${unitPortrait(t)}" alt=""><b>x${battle.reserve[t] || 0}</b></button>`).join('') || '<i>Sin tropas en reserva</i>'}
        ${battle.airstrikes > 0 || session.airstrikeArmed ? `<button class="troop strike ${session.airstrikeArmed ? 'sel' : ''}" data-act="armAirstrike"><img src="${iconURL('airstrike')}" alt=""><b>Bombardeo</b></button>` : ''}
      </div>
      <button class="btn danger" data-act="endBattle">Retirada</button>
    </div>`;
  hud.classList.remove('hidden');
  updateBattleHudLive();
}

export function updateBattleHudLive() {
  if (!battle.active || !qs('#bTime')) return;
  const t = Math.max(0, Math.ceil(battle.timeLeft));
  const pct = Math.floor(destructionPct());
  const stars = (pct >= 50 ? 1 : 0) + (battle.hqDown ? 1 : 0) + (pct >= 100 ? 1 : 0);
  qs('#bTime').innerHTML = `${ic('timer', 16)} ${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')}`;
  qs('#bPct').textContent = `${pct}%`;
  qs('#bStars').innerHTML = starsHtml(stars);
  const left = battle.waves.filter((w) => !w.launched).length;
  qs('#bWave').textContent = battle.waveClock === null ? 'Esperando contacto' : left ? `Oleada ${battle.waveIndex}/${battle.waves.length}` : 'Sin más oleadas';
  qs('#bAlive').textContent = `${battle.units.filter((u) => u.team === 'def' && u.alive).length} invasores`;
  const boss = battle.boss;
  qs('#bBoss').classList.toggle('hidden', !boss || !boss.alive);
  if (boss && boss.alive) qs('#bBossBar').style.width = (boss.hp / boss.maxHp) * 100 + '%';
}

// ================= TEMPORIZADORES EN TEXTO =================

export function updateTimers() {
  const now = Date.now();
  document.querySelectorAll('[data-ends]').forEach((e) => (e.textContent = fmtTime((+e.dataset.ends - now) / 1000)));
  document.querySelectorAll('[data-gems-ends]').forEach((e) => (e.textContent = creditsForMs(+e.dataset.gemsEnds - now)));
}

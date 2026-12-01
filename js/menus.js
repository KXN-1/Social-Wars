// menus.js — Contenido de las ventanas: Construir, Ejército, Atacar/Ranking, Misiones, Ajustes, Info y reportes.
import {
  CONFIG, BUILDINGS, BUILD_CATEGORIES, TROOPS, MISSIONS, RESOURCES, scaledCost, buildTimeMs,
  maxCountFor, troopStats, productionPerHour, buildingHp, gemsForMs,
} from './data.js';
import { state, session, countType, thLevel, armyHousing, armyCapacity, maxBarracksLevel, armyCount } from './state.js';
import { checkBuild, checkTrain, queueTimeLeft, trainingSpeed } from './buildings.js';
import { enemyChoices, rankingList } from './enemy.js';
import { missionStatus } from './missions.js';
import { costHtml, openModal, starsHtml } from './ui.js';
import { fmt, fmtTime } from './utils.js';

const decorIcon = (type) => BUILDINGS[type].icon || { tree: '🌳', flowers: '🌷', wall: '🧱' }[type];

// ================= CONSTRUIR =================

function buildCard(type) {
  const d = BUILDINGS[type];
  const err = checkBuild(type);
  const max = maxCountFor(type, thLevel());
  const locked = state.player.level < d.reqLevel;
  return `<button class="card ${err ? 'off' : ''}" data-act="pickBuild" data-type="${type}">
    <div class="card-ico">${decorIcon(type)}</div>
    <b>${d.name}</b>
    <small>${locked ? `🔒 Nivel ${d.reqLevel}` : `${countType(type)}/${max} · ⏱ ${fmtTime(buildTimeMs(type, 1) / 1000)}`}</small>
    <div class="card-cost">${costHtml(scaledCost(type, 1))}</div>
  </button>`;
}

/** Abre el menú de construcción. */
export function openBuildMenu() {
  openModal('🔨 Construir', () => BUILD_CATEGORIES.map((c) => {
    const types = Object.keys(BUILDINGS).filter((t) => BUILDINGS[t].category === c.id);
    return `<h3>${c.name}</h3><div class="cards">${types.map(buildCard).join('')}</div>`;
  }).join('') + `<p class="hint">Constructores ocupados: ${state.buildings.filter((b) => b.build && !BUILDINGS[b.type].noBuilder).length}/${CONFIG.builders}. Murallas y decoración no ocupan constructor.</p>`);
}

// ================= EJÉRCITO =================

function troopCard(type) {
  const st = troopStats(type, Math.max(1, maxBarracksLevel()));
  const err = checkTrain(type);
  const locked = maxBarracksLevel() < st.reqBarracks;
  return `<div class="troop-card ${locked ? 'off' : ''}">
    <div class="card-ico">${st.icon}</div>
    <div class="troop-info"><b>${st.name}</b> <small>x${state.army[type]} listos</small>
      <small class="desc">${st.desc}</small>
      <small>❤️ ${st.hp} · ⚔️ ${Math.round(st.damage)} · 🎯 ${st.range} · 🏠 ${st.housing} · ⏱ ${st.timeSec}s</small></div>
    <button class="btn ${err ? 'off' : 'ok'}" data-act="train" data-type="${type}">
      ${locked ? `🔒 Cuartel ${st.reqBarracks}` : 'Entrenar ' + costHtml(st.cost)}</button>
  </div>`;
}

function queueHtml() {
  if (!state.trainQueue.length) return '<p class="hint">La cola de entrenamiento está vacía.</p>';
  const left = queueTimeLeft();
  return `<div class="queue">${state.trainQueue.map((q, i) =>
    `<button class="q-item" data-act="cancelTrain" data-i="${i}" title="Cancelar">${TROOPS[q.type].icon}<small>✕</small></button>`).join('')}</div>
    <p class="hint">Listo en <b data-ends="${Date.now() + left}"></b> (${trainingSpeed()} cuartel/es entrenando)
    <button class="btn gem" data-act="speedTrain">⚡ Terminar ya 💎${gemsForMs(left)}</button></p>`;
}

/** Abre el menú de ejército. */
export function openArmyMenu() {
  openModal('⚔️ Ejército', () => {
    if (!trainingSpeed()) return '<p class="empty">Necesitas un <b>Cuartel</b> terminado para entrenar tropas.<br><br><button class="btn ok" data-act="openBuild">🔨 Ir a Construir</button></p>';
    return `<div class="army-bar">🏠 Capacidad: <b>${armyHousing()}/${armyCapacity()}</b> · Nivel de tropas: <b>${maxBarracksLevel()}</b></div>
      <p class="hint">💡 Guerrero vence a Arquero · Arquero vence a Mago y Gigante · Mago arrasa grupos de Guerreros · Gigante derriba murallas.</p>
      ${Object.keys(TROOPS).map(troopCard).join('')}
      <h3>Cola de entrenamiento</h3>${queueHtml()}`;
  });
}

// ================= ATACAR / RANKING =================

function enemyCard(e, i) {
  const diff = ['Normal', 'Difícil', 'Muy difícil'][i];
  const nT = e.buildings.filter((b) => b.type === 'tower').length;
  const nW = e.buildings.filter((b) => b.type === 'wall').length;
  return `<div class="enemy-card d${i}">
    <div><b>${e.name}</b> <small>Nivel ${e.level} · ${diff}</small>
    <small>🏹 ${nT} torres · 🧱 ${nW} murallas · 👥 ${e.defenders.length} defensores</small>
    <small>Botín: ${RESOURCES.gold.icon}${fmt(e.loot.gold)} ${RESOURCES.food.icon}${fmt(e.loot.food)} ${RESOURCES.wood.icon}${fmt(e.loot.wood)} · 🏆 ${e.trophies}</small></div>
    <button class="btn ok" data-act="attack" data-i="${i}" ${armyCount() ? '' : 'disabled'}>⚔️ ¡Atacar!</button>
  </div>`;
}

function rankingHtml() {
  return `<table class="rank"><tr><th>#</th><th>Jugador</th><th>Nv</th><th>🏆</th></tr>
    ${rankingList().map((r, i) => `<tr class="${r.me ? 'me' : ''}"><td>${i + 1}</td><td>${r.name}</td><td>${r.level}</td><td>${r.trophies}</td></tr>`).join('')}
  </table><p class="hint">Ranking local simulado. Gana trofeos atacando y defendiendo.</p>`;
}

/** Abre el menú de ataque (rivales y ranking). */
export function openAttackMenu() {
  openModal('🗺️ Atacar', () => {
    const tabs = `<div class="tabs"><button class="${session.attackTab === 'rivals' ? 'sel' : ''}" data-act="attackTab" data-tab="rivals">Rivales</button>
      <button class="${session.attackTab === 'rank' ? 'sel' : ''}" data-act="attackTab" data-tab="rank">🏆 Ranking</button></div>`;
    if (session.attackTab === 'rank') return tabs + rankingHtml();
    const choices = enemyChoices();
    session.enemyChoices = choices;
    const warn = armyCount() ? `Tropas listas: ${Object.entries(state.army).filter(([, n]) => n).map(([t, n]) => TROOPS[t].icon + n).join(' ')}`
      : '⚠️ No tienes tropas. Entrena algunas en el <b>Ejército</b>.';
    return `${tabs}<p class="hint">${warn}</p>${choices.map(enemyCard).join('')}
      <button class="btn" data-act="reroll">🔄 Buscar otros rivales</button>`;
  });
}

// ================= MISIONES =================

/** Abre la lista de misiones. */
export function openMissionsMenu() {
  openModal('📜 Misiones', () => MISSIONS.map((m) => {
    const s = missionStatus(m);
    const btn = s.claimed ? '<span class="done">✔ Cobrada</span>'
      : `<button class="btn ${s.done ? 'ok' : 'off'}" data-act="claim" data-id="${m.id}" ${s.done ? '' : 'disabled'}>💎 ${m.gems}</button>`;
    return `<div class="mission ${s.claimed ? 'claimed' : ''}"><div><b>${m.name}</b><small>${m.desc}</small>
      <div class="prog"><i style="width:${(s.value / s.target) * 100}%"></i><span>${fmt(s.value)}/${fmt(s.target)}</span></div></div>${btn}</div>`;
  }).join(''));
}

// ================= AJUSTES =================

/** Abre los ajustes. */
export function openSettingsMenu() {
  openModal('⚙️ Ajustes', () => `
    <div class="setting"><span>🔊 Sonido</span><button class="btn" data-act="toggleSound">${state.settings.sound ? 'Activado' : 'Desactivado'}</button></div>
    <div class="setting"><span>💾 Exportar partida (JSON)</span><button class="btn" data-act="exportSave">Descargar</button></div>
    <div class="setting"><span>📂 Importar partida</span><button class="btn" data-act="importSave">Elegir archivo</button></div>
    <div class="setting"><span>🎓 Tutorial</span><button class="btn" data-act="restartTutorial">Repetir</button></div>
    <div class="setting"><span>🗑️ Reiniciar partida</span><button class="btn danger" data-act="resetGame">Reiniciar</button></div>
    <p class="hint">La partida se guarda sola cada 10 s y al cerrar la pestaña. Juego original con licencia MIT: todo el arte se dibuja por código.</p>`);
}

// ================= INFO DE EDIFICIO =================

/** Tabla con los valores por nivel de un edificio. */
export function openInfo(b) {
  const d = BUILDINGS[b.type];
  const rows = [1, 2, 3, 4, 5].map((l) => {
    let extra = '';
    if (d.produces) extra = `${fmt(productionPerHour(b.type, l))}/h`;
    return `<tr class="${l === b.level ? 'me' : ''}"><td>${l}</td><td>${costHtml(scaledCost(b.type, l)).replace(/lack/g, '')}</td>
      <td>${fmtTime(buildTimeMs(b.type, l) / 1000)}</td><td>${fmt(buildingHp(b.type, l))}</td><td>${extra}</td></tr>`;
  }).join('');
  openModal(`${decorIcon(b.type)} ${d.name}`, () => `<p>${d.desc}</p>
    ${d.decor ? '' : `<table class="rank"><tr><th>Nv</th><th>Coste</th><th>Tiempo</th><th>❤️</th><th>${d.produces ? 'Prod.' : ''}</th></tr>${rows}</table>`}`);
}

// ================= REPORTES =================

/** Resultado de un ataque. */
export function openBattleResult(r, enemyName) {
  openModal(r.win ? '🏆 ¡Victoria!' : '💀 Derrota', () => `
    <div class="result"><div class="big-stars">${starsHtml(r.stars)}</div>
    <p><b>${enemyName}</b> — destrucción ${r.pct}%</p>
    <p>Botín: ${RESOURCES.gold.icon} ${fmt(r.loot.gold)} · ${RESOURCES.food.icon} ${fmt(r.loot.food)} · ${RESOURCES.wood.icon} ${fmt(r.loot.wood)}</p>
    <p>⭐ +${r.xp} XP · 🏆 ${r.trophies >= 0 ? '+' : ''}${r.trophies}${r.gems ? ` · 💎 +${r.gems}` : ''}</p>
    <button class="btn ok" data-act="leaveBattle">🏰 Volver a casa</button></div>`);
}

/** Ataques recibidos mientras el jugador estaba fuera. */
export function openRaidReport(reports) {
  openModal('🛡️ Ataques recibidos', () => `<p class="hint">Mientras estabas fuera…</p>` + reports.map((r) => `
    <div class="mission"><div><b>${r.name}</b><small>${r.repelled ? '✅ ¡Tus defensas lo rechazaron!' :
      `❌ Te robó ${RESOURCES.gold.icon}${fmt(r.lost.gold)} ${RESOURCES.food.icon}${fmt(r.lost.food)} ${RESOURCES.wood.icon}${fmt(r.lost.wood)}`}</small></div>
      <span>🏆 ${r.trophies >= 0 ? '+' : ''}${r.trophies}</span></div>`).join('') +
    '<p class="hint">💡 Construye Torres y Murallas para defenderte mejor.</p>');
}

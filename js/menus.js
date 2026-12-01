// menus.js — Contenido de las ventanas: Construir, Ejército, Atacar (campaña, rivales, ranking), Misiones,
// Ajustes, Info de edificio, parcelas y reportes.
import {
  CONFIG, BUILDINGS, BUILD_CATEGORIES, TROOPS, ENEMIES, MISSIONS, RESOURCES, CAMPAIGN, scaledCost, buildTimeMs,
  maxCountFor, troopStats, productionPerHour, buildingHp,
} from './data.js';
import { state, session, countType, hqLevel, armyHousing, armyCapacity, bestLevelOf, armyCount } from './state.js';
import { checkBuild, checkTrain, queueTimeLeft, trainingSpeed, buildersBusy } from './buildings.js';
import { enemyChoices, rankingList, campaignEnemy } from './enemy.js';
import { missionStatus } from './missions.js';
import { chapterStatus, campaignMapURL, NODE_POS } from './campaign.js';
import { nextParcelCost, parcelUnlockable } from './map.js';
import { costHtml, openModal, starsHtml } from './ui.js';
import { ic, costIcons, buildingPortrait, unitPortrait, RES_ICON } from './render/icons.js';
import { fmt, fmtTime } from './utils.js';
import { creditsForMs } from './data.js';

// ================= CONSTRUIR =================

function buildCard(type) {
  const d = BUILDINGS[type];
  const err = checkBuild(type);
  const max = maxCountFor(type, hqLevel());
  const locked = state.player.level < d.reqLevel || max === 0;
  return `<button class="card ${err ? 'off' : ''}" data-act="pickBuild" data-type="${type}" title="${err || d.desc}">
    <img class="card-img" src="${buildingPortrait(type)}" alt="">
    <b>${d.name}</b>
    <small>${locked ? `${ic('lock', 13)} ${state.player.level < d.reqLevel ? 'Nivel ' + d.reqLevel : 'Mejora el Cuartel General'}` : `${countType(type)}/${max} · ${ic('timer', 13)} ${fmtTime(buildTimeMs(type, 1) / 1000)}`}</small>
    <div class="card-cost">${costHtml(scaledCost(type, 1))}</div>
  </button>`;
}

export function openBuildMenu() {
  openModal('Construir', () => BUILD_CATEGORIES.map((c) => {
    const types = Object.keys(BUILDINGS).filter((t) => BUILDINGS[t].category === c.id);
    return `<h3>${c.name}</h3><div class="cards">${types.map(buildCard).join('')}</div>`;
  }).join('') + `<p class="hint">Ingenieros ocupados: ${buildersBusy()}/${CONFIG.builders}. Barreras y decoración no ocupan ingeniero.</p>`, 'build');
}

// ================= EJÉRCITO =================

function troopCard(type) {
  const st = troopStats(type, Math.max(1, bestLevelOf('training')));
  const err = checkTrain(type);
  const lockedBy = Object.entries(st.req).find(([bt, l]) => bestLevelOf(bt) < l);
  return `<div class="troop-card ${lockedBy ? 'off' : ''}">
    <img class="troop-img" src="${unitPortrait(type)}" alt="">
    <div class="troop-info"><b>${st.name}</b> <small>x${state.army[type] || 0} listos</small>
      <small class="desc">${st.desc}</small>
      <small>Vida ${st.hp} · Daño ${Math.round(st.damage)} · Alcance ${st.range} · Plazas ${st.housing} · ${st.timeSec}s</small></div>
    <button class="btn ${err ? 'off' : 'ok'}" data-act="train" data-type="${type}">
      ${lockedBy ? `${ic('lock', 14)} ${BUILDINGS[lockedBy[0]].name} ${lockedBy[1]}` : 'Entrenar ' + costHtml(st.cost)}</button>
  </div>`;
}

function queueHtml() {
  if (!state.trainQueue.length) return '<p class="hint">La cola de entrenamiento está vacía.</p>';
  const left = queueTimeLeft();
  return `<div class="queue">${state.trainQueue.map((q, i) =>
    `<button class="q-item" data-act="cancelTrain" data-i="${i}" title="Cancelar"><img src="${unitPortrait(q.type)}" alt=""><small>${ic('close', 12)}</small></button>`).join('')}</div>
    <p class="hint">Listo en <b data-ends="${Date.now() + left}"></b> (${trainingSpeed()} campo/s entrenando)
    <button class="btn gem" data-act="speedTrain">${ic('bolt', 15)} Terminar ya ${ic('credits', 14)}${creditsForMs(left)}</button></p>`;
}

export function openArmyMenu() {
  openModal('Ejército', () => {
    if (!trainingSpeed()) return `<p class="empty">Necesitas un <b>Campo de entrenamiento</b> terminado para entrenar tropas.<br><br><button class="btn ok" data-act="openBuild">${ic('build', 16)} Ir a Construir</button></p>`;
    return `<div class="army-bar">${ic('army', 18)} Capacidad: <b>${armyHousing()}/${armyCapacity()}</b> · Nivel de tropas: <b>${bestLevelOf('training')}</b></div>
      <p class="hint">Soldado vence a Francotirador · Francotirador derriba Drones · Dron arrasa grupos de Soldados · el Tanque aplasta barreras.</p>
      ${Object.keys(TROOPS).map(troopCard).join('')}
      <h3>Cola de entrenamiento</h3>${queueHtml()}`;
  }, 'army');
}

// ================= ATACAR =================

function lootHtml(loot) {
  return Object.entries(loot).map(([r, v]) => `${ic(RES_ICON[r], 14)}${fmt(v)}`).join(' ');
}

function enemyRoster(e) {
  const types = [...new Set(e.waves.flatMap((w) => w.units))];
  return types.map((t) => `<img class="mini" src="${unitPortrait(t)}" title="${ENEMIES[t].name}" alt="">`).join('');
}

function enemyCard(e, i, act = 'attack') {
  const diff = ['Normal', 'Difícil', 'Muy difícil'][i] || '';
  const nT = e.buildings.filter((b) => b.type === 'turret').length;
  return `<div class="enemy-card d${i}">
    <div><b>${e.name}</b> <small>Nivel ${e.level}${diff ? ' · ' + diff : ''}</small>
    <small>${nT} torretas · ${e.waves.length} oleadas ${enemyRoster(e)}</small>
    <small>Botín: ${lootHtml(e.loot)} · ${ic('trophy', 14)} ${e.trophies}</small></div>
    <button class="btn ok" data-act="${act}" data-i="${i}" ${armyCount() ? '' : 'disabled'}>${ic('attack', 16)} Atacar</button>
  </div>`;
}

function campaignHtml() {
  const nodes = CAMPAIGN.map((ch, i) => {
    const s = chapterStatus(i);
    const [x, y] = NODE_POS[i];
    return `<button class="node ${s} ${ch.boss ? 'boss' : ''}" style="left:${x * 100}%;top:${y * 100}%" data-act="chapter" data-i="${i}" ${s === 'locked' ? 'disabled' : ''} title="${ch.name}">${s === 'done' ? ic('check', 18) : s === 'locked' ? ic('lock', 16) : i + 1}</button>`;
  }).join('');
  const cur = state.campaignDone < CAMPAIGN.length ? state.campaignDone : null;
  return `<div class="camp-map"><img src="${campaignMapURL()}" alt="Mapa de campaña">${nodes}</div>
    ${cur !== null ? enemyCard(campaignEnemy(cur), 0, 'attackChapter').replace('Normal', `Capítulo ${cur + 1}`) : '<p class="empty">¡Campaña completada! El Titán Mecánico ha caído.</p>'}`;
}

function rankingHtml() {
  return `<table class="rank"><tr><th>#</th><th>Comandante</th><th>Nv</th><th>${ic('trophy', 14)}</th></tr>
    ${rankingList().map((r, i) => `<tr class="${r.me ? 'me' : ''}"><td>${i + 1}</td><td>${r.name}</td><td>${r.level}</td><td>${r.trophies}</td></tr>`).join('')}
  </table><p class="hint">Ranking local simulado. Gana medallas atacando y defendiendo.</p>`;
}

export function openAttackMenu() {
  openModal('Atacar', () => {
    const tab = (id, name) => `<button class="${session.attackTab === id ? 'sel' : ''}" data-act="attackTab" data-tab="${id}">${name}</button>`;
    const tabs = `<div class="tabs">${tab('campaign', 'Campaña')}${tab('rivals', 'Campamentos')}${tab('rank', 'Ranking')}</div>`;
    const warn = armyCount() ? `Tropas listas: ${Object.entries(state.army).filter(([, n]) => n).map(([t, n]) => `<img class="mini" src="${unitPortrait(t)}" alt="">${n}`).join(' ')}`
      : 'No tienes tropas. Entrena algunas en <b>Ejército</b>.';
    if (session.attackTab === 'rank') return tabs + rankingHtml();
    if (session.attackTab === 'campaign') return `${tabs}<p class="hint">${warn}</p>${campaignHtml()}`;
    const choices = enemyChoices();
    session.enemyChoices = choices;
    return `${tabs}<p class="hint">${warn}</p>${choices.map((e, i) => enemyCard(e, i)).join('')}
      <button class="btn" data-act="reroll">${ic('reset', 15)} Buscar otros campamentos</button>`;
  }, 'attack');
}

// ================= MISIONES =================

export function openMissionsMenu() {
  openModal('Misiones', () => MISSIONS.map((m) => {
    const s = missionStatus(m);
    const btn = s.claimed ? `<span class="done">${ic('check', 16)} Cobrada</span>`
      : `<button class="btn ${s.done ? 'ok' : 'off'}" data-act="claim" data-id="${m.id}" ${s.done ? '' : 'disabled'}>${ic('credits', 15)} ${m.credits}</button>`;
    return `<div class="mission ${s.claimed ? 'claimed' : ''}"><div><b>${m.name}</b><small>${m.desc}</small>
      <div class="prog"><i style="width:${(s.value / s.target) * 100}%"></i><span>${fmt(s.value)}/${fmt(s.target)}</span></div></div>${btn}</div>`;
  }).join(''), 'missions');
}

// ================= AJUSTES =================

export function openSettingsMenu() {
  openModal('Ajustes', () => `
    <div class="setting"><span>${ic('sound', 18)} Sonido</span><button class="btn" data-act="toggleSound">${state.settings.sound ? 'Activado' : 'Desactivado'}</button></div>
    <div class="setting"><span>${ic('save', 18)} Exportar partida (JSON)</span><button class="btn" data-act="exportSave">Descargar</button></div>
    <div class="setting"><span>${ic('load', 18)} Importar partida</span><button class="btn" data-act="importSave">Elegir archivo</button></div>
    <div class="setting"><span>${ic('missions', 18)} Tutorial</span><button class="btn" data-act="restartTutorial">Repetir</button></div>
    <div class="setting"><span>${ic('reset', 18)} Reiniciar partida</span><button class="btn danger" data-act="resetGame">Reiniciar</button></div>
    <p class="hint">La partida se guarda sola cada 10 s y al cerrar la pestaña. Las partidas de la versión anterior se convierten solas al nuevo formato. Juego original (MIT): todo el arte y el sonido se generan por código.</p>`, 'settings');
}

// ================= INFO, PARCELAS Y REPORTES =================

export function openInfo(b) {
  const d = BUILDINGS[b.type];
  const rows = [1, 2, 3, 4, 5].map((l) => `<tr class="${l === b.level ? 'me' : ''}"><td>${l}</td><td>${costIcons(scaledCost(b.type, l))}</td>
      <td>${fmtTime(buildTimeMs(b.type, l) / 1000)}</td><td>${fmt(buildingHp(b.type, l))}</td><td>${d.produces ? fmt(productionPerHour(b.type, l)) + '/h' : ''}</td></tr>`).join('');
  openModal(d.name, () => `<div class="info-head"><img src="${buildingPortrait(b.type, Math.max(1, b.level))}" alt=""><p>${d.desc}</p></div>
    ${d.decor ? '' : `<table class="rank"><tr><th>Nv</th><th>Coste</th><th>Tiempo</th><th>Vida</th><th>${d.produces ? 'Prod.' : ''}</th></tr>${rows}</table>`}`, 'info');
}

/** Ventana para despejar una parcela bloqueada. */
export function openParcel(i) {
  openModal('Zona bloqueada', () => parcelUnlockable(i)
    ? `<p>Esta parcela está llena de chatarra de la invasión y matorrales. Los ingenieros pueden despejarla.</p>
       <p>Coste: ${costHtml(nextParcelCost())}</p><button class="btn ok" data-act="unlockParcel" data-i="${i}">${ic('build', 16)} Despejar zona</button>`
    : '<p>Primero despeja una parcela vecina para llegar hasta aquí.</p>', 'lock');
}

export function openBattleResult(r, enemyName) {
  openModal(r.win ? '¡Victoria!' : 'Retirada', () => `
    <div class="result"><div class="big-stars">${starsHtml(r.stars)}</div>
    <p><b>${enemyName}</b> — destrucción ${r.pct}%</p>
    <p>Botín: ${lootHtml(r.loot)}</p>
    <p>${ic('xp', 16)} +${r.xp} XP · ${ic('trophy', 16)} ${r.trophies >= 0 ? '+' : ''}${r.trophies}${r.credits ? ` · ${ic('credits', 16)} +${r.credits}` : ''}</p>
    ${r.chapterDone ? '<p class="good">¡Capítulo de campaña completado!</p>' : ''}
    <button class="btn ok" data-act="leaveBattle">Volver a la base</button></div>`, r.win ? 'trophy' : 'siren');
}

export function openRaidReport(reports) {
  openModal('Ataques recibidos', () => '<p class="hint">Mientras estabas fuera…</p>' + reports.map((r) => `
    <div class="mission"><div><b>${r.name}</b><small>${r.repelled ? '¡Tus defensas la rechazaron!' : `Se llevaron ${lootHtml(r.lost)}`}</small></div>
      <span>${ic('trophy', 15)} ${r.trophies >= 0 ? '+' : ''}${r.trophies}</span></div>`).join('') +
    '<p class="hint">Construye Torretas, Barreras y un Radar para defenderte mejor.</p>', 'siren');
}

void RESOURCES;

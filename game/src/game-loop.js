// Boot, helm, and the frame. Ties wind, crew, cargo, chart, and the cannon arc together.

import { voyage, resetVoyage } from './voyage-state.js';
import { pointOfSail, windChangesSpeed, windName } from './wind-glass.js';
import { helmAnswersAtOnce, sailSheet } from './helm-answer.js';
import { assignCrewHands, reloadSeconds, arcYards, crewTradesAgainstGuns } from './crew-hands.js';
import { cargoWeightTons, cargoTradesAgainstSpeed, jettisonCask, sellGood, buyGood } from './cargo-hold.js';
import { cameraOf, projectToChart, unprojectFromChart, nearestQuay, places } from './chart-sea.js';
import { foes, resetFoes, stepEnemySails, damageFoe } from './enemy-sail.js';
import { cannonArcOnWater, gunPort, fireBroadside, shotDamage } from './cannon-arc.js';
import { swellLiftsHull } from './swell-lift.js';
import { drawChartedSea } from './draw-chart.js';
import { drawShipSilhouettes, foeScreen } from './draw-ships.js';
import { drawCannonArc } from './draw-broadside.js';
import { ensureSeaSound, cannonReport, setWindLoudness } from './sea-sound.js';

const keys = new Set();
let sailTrim = 0;
let started = false;

export function startLampblack() {
  const canvas = document.getElementById('charted-sea');
  const ctx = canvas.getContext('2d');
  const mode = (location.hash || '').replace('#', '');
  resetVoyage(mode);
  resetFoes(mode);
  fitStage();
  window.addEventListener('resize', fitStage);
  bindInput(canvas);
  bindTrade();
  const status = document.getElementById('status');
  let last = performance.now();
  function frame(now) {
    const dt = Math.min(0.033, (now - last) / 1000);
    last = now;
    if (!voyage.frozen) step(dt);
    paint(ctx);
    writeHud();
    if (status) status.textContent = voyage.log;
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
  started = true;
}

function fitStage() {
  const stage = document.getElementById('stage');
  const scale = Math.min(window.innerWidth / 1280, window.innerHeight / 800);
  stage.style.transform = `scale(${scale})`;
  stage.style.left = `${(window.innerWidth - 1280 * scale) / 2}px`;
  stage.style.top = `${(window.innerHeight - 800 * scale) / 2}px`;
}

function bindInput(canvas) {
  window.addEventListener('keydown', (event) => {
    if (event.repeat) return;
    ensureSeaSound();
    if (voyage.frozen && !event.metaKey && !event.ctrlKey) releaseHold();
    keys.add(event.key.toLowerCase());
    const key = event.key.toLowerCase();
    if (key === '1') voyage.hands = assignCrewHands(voyage.hands, 'sails');
    if (key === '2') voyage.hands = assignCrewHands(voyage.hands, 'guns');
    if (key === '3') voyage.hands = assignCrewHands(voyage.hands, 'pumps');
    if (key === 'j') voyage.hold = jettisonCask(voyage.hold);
    if (key === 'e') toggleDock();
    if (key === 'r') {
      resetVoyage('');
      resetFoes('');
      voyage.frozen = false;
    }
    if (key === ' ' || key === 'f') {
      event.preventDefault();
      tryFire();
    }
    if (key === 'w') sailTrim = 1;
    if (key === 's') sailTrim = -1;
  });
  window.addEventListener('keyup', (event) => {
    keys.delete(event.key.toLowerCase());
    const key = event.key.toLowerCase();
    if (key === 'w' || key === 's') sailTrim = 0;
  });
  canvas.addEventListener('mousemove', (event) => {
    const point = canvasPoint(event, canvas);
    const cam = cameraOf(voyage);
    const world = unprojectFromChart(point.x, point.y, cam);
    if (!world) return;
    voyage.aim = world;
    voyage.mouseAimed = true;
  });
  canvas.addEventListener('mousedown', () => {
    ensureSeaSound();
    if (voyage.frozen) releaseHold();
    tryFire();
  });
  document.getElementById('crew-sails-more').addEventListener('click', () => shift('sails'));
  document.getElementById('crew-guns-more').addEventListener('click', () => shift('guns'));
  document.getElementById('crew-pumps-more').addEventListener('click', () => shift('pumps'));
  document.getElementById('jettison').addEventListener('click', () => {
    voyage.hold = jettisonCask(voyage.hold);
  });
}

function shift(station) {
  if (voyage.frozen) releaseHold();
  voyage.hands = assignCrewHands(voyage.hands, station);
}

function releaseHold() {
  voyage.frozen = false;
  voyage.won = null;
  voyage.shots = [];
}

function canvasPoint(event, canvas) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: (event.clientX - rect.left) * (canvas.width / rect.width),
    y: (event.clientY - rect.top) * (canvas.height / rect.height),
  };
}

function readHelm() {
  let helm = 0;
  if (keys.has('a') || keys.has('arrowleft')) helm -= 1;
  if (keys.has('d') || keys.has('arrowright')) helm += 1;
  return helm;
}

function tryFire() {
  if (voyage.frozen) releaseHold();
  const range = arcYards(voyage.hands.guns, voyage.hold.powder);
  const fired = fireBroadside(voyage, range);
  if (!fired) return;
  voyage.reload = reloadSeconds(voyage.hands.guns);
  cannonReport();
  voyage.log = 'Broadside. The shot has weight along the arc.';
}

function toggleDock() {
  if (voyage.docked) {
    voyage.docked = null;
    voyage.sail = Math.max(voyage.sail, 0.4);
    voyage.log = 'Cast off. The helm is yours.';
    return;
  }
  const quay = nearestQuay(voyage.x, voyage.y);
  if (!quay) {
    voyage.log = 'No quay in reach. Soot Quay lies west, Glass Cay east.';
    return;
  }
  voyage.docked = quay.id;
  voyage.sail = 0.2;
  voyage.log = `Alongside ${quay.name}.`;
}

function step(dt) {
  voyage.time += dt;
  voyage.windFrom += Math.sin(voyage.time * 0.07) * 0.012 * dt;
  voyage.windKn = 14 + Math.sin(voyage.time * 0.23) * 2.2;
  const reading = readingOf();
  voyage.heading = helmAnswersAtOnce(voyage.heading, readHelm(), reading.kn, dt);
  voyage.sail = sailSheet(voyage.sail, sailTrim, dt);
  if (!voyage.docked) {
    const units = reading.kn * 2.2;
    voyage.x += Math.sin(voyage.heading) * units * dt;
    voyage.y += Math.cos(voyage.heading) * units * dt;
    keepOffIslands();
  }
  if (!voyage.mouseAimed) aimAtNearest();
  voyage.reload = Math.max(0, voyage.reload - dt);
  voyage.kick = Math.max(0, voyage.kick - dt * 14);
  stepShots(dt);
  stepSplashes(dt);
  stepEnemySails(dt, voyage, (foe, amount) => {
    const pumped = Math.min(amount, voyage.hands.pumps * 0.35);
    voyage.hull = Math.max(0, voyage.hull - (amount - pumped));
    voyage.log = `${foe.name} answers. Hull ${Math.round(voyage.hull)}.`;
    if (voyage.hull <= 0 && !voyage.won) {
      voyage.won = 'lost';
      voyage.log = 'Wick is hulled. R sails again.';
    }
  });
  if (voyage.hands.pumps > 0 && voyage.hull < 100 && voyage.hull > 0) {
    voyage.hull = Math.min(100, voyage.hull + voyage.hands.pumps * 0.35 * dt);
  }
  checkWin();
  setWindLoudness(reading.kn);
}

function readingOf() {
  const point = pointOfSail(voyage.heading, voyage.windFrom);
  const tons = cargoWeightTons(voyage.hold);
  const speed = windChangesSpeed(voyage.windKn, point.factor, voyage.sail, voyage.hands.sails, tons);
  return { ...point, ...speed, tons };
}

function aimAtNearest() {
  let best = null;
  let bestD = 1e9;
  for (const foe of foes) {
    if (foe.hull <= 0) continue;
    const d = Math.hypot(foe.x - voyage.x, foe.y - voyage.y);
    if (d < bestD) {
      best = foe;
      bestD = d;
    }
  }
  if (best) voyage.aim = { x: best.x, y: best.y };
}

function keepOffIslands() {
  for (const place of places) {
    const dx = voyage.x - place.x;
    const dy = voyage.y - place.y;
    const dist = Math.hypot(dx, dy) || 1;
    if (dist < place.r + 18) {
      voyage.x = place.x + (dx / dist) * (place.r + 18);
      voyage.y = place.y + (dy / dist) * (place.r + 18);
    }
  }
}

function stepShots(dt) {
  for (const shot of voyage.shots) shot.t += dt / 0.7;
  const pending = voyage.splashes.filter((splash) => splash.age < 0);
  for (const splash of voyage.splashes) splash.age += dt;
  for (const splash of pending) {
    if (splash.age >= 0 && !splash.resolved) {
      splash.resolved = true;
      resolveHit(splash);
    }
  }
  voyage.shots = voyage.shots.filter((shot) => shot.t < 1.05);
}

function resolveHit(splash) {
  let struck = null;
  for (const foe of foes) {
    if (foe.hull <= 0) continue;
    if (Math.hypot(foe.x - splash.x, foe.y - splash.y) < 42) struck = foe;
  }
  if (!struck) {
    voyage.log = 'The arc lands on open water.';
    return;
  }
  const amount = shotDamage(voyage.hands.guns);
  const foe = damageFoe(struck.id, amount);
  if (!foe) return;
  voyage.log = `${foe.name} hulled for ${Math.round(amount)}.`;
  if (foe.hull <= 0) voyage.log = `${foe.name} strikes her colours.`;
}

function stepSplashes(dt) {
  voyage.splashes = voyage.splashes.filter((splash) => splash.age < splash.life);
}

function checkWin() {
  if (voyage.won) return;
  const flagship = foes.find((foe) => foe.id === 'cinnabar');
  if (flagship && flagship.hull <= 0) {
    voyage.won = 'cinnabar';
    voyage.log = 'Cinnabar strikes her colours. The cays are yours.';
  } else if (voyage.oilLanded >= 4) {
    voyage.won = 'oil';
    voyage.log = 'Four casks of lamp oil landed. The voyage pays.';
  }
}

function paint(ctx) {
  const cam = cameraOf(voyage);
  const reading = readingOf();
  const range = arcYards(voyage.hands.guns, voyage.hold.powder);
  const from = gunPort(voyage);
  const arc = cannonArcOnWater(from, voyage.aim, range);
  const swell = swellLiftsHull(voyage.frozen ? 1.2 : voyage.time);
  drawChartedSea(ctx, cam, voyage.frozen ? 1.2 : voyage.time, voyage.kick);
  const screens = [];
  for (const foe of foes) {
    const projected = projectToChart(foe.x, foe.y, cam);
    const dist = Math.hypot(foe.x - voyage.x, foe.y - voyage.y);
    const screen = foeScreen(foe, projected, dist);
    if (screen && screen.sx > -40 && screen.sx < 1320) screens.push(screen);
  }
  const shot = voyage.shots[0];
  drawCannonArc(ctx, cam, arc, shot ? Math.min(1, shot.t) : null, voyage.splashes);
  drawShipSilhouettes(ctx, voyage, foes, screens, swell.bob, swell.heel);
  const call = document.getElementById('enemy-sail-call');
  const horizonFoe = screens.find((item) => item.foe.id === 'cinnabar') || screens[0];
  if (call && horizonFoe && horizonFoe.sx > 320 && horizonFoe.sx < 940) {
    call.hidden = false;
    call.style.left = `${Math.max(460, Math.min(800, horizonFoe.sx))}px`;
    call.style.top = `${Math.max(62, horizonFoe.sy - horizonFoe.sailH - 28)}px`;
    call.textContent = horizonFoe.foe.hull <= 0
      ? 'CINNABAR STRIKES HER COLOURS'
      : 'CINNABAR · ENEMY SAIL · HORIZON';
  } else if (call) {
    call.hidden = true;
  }
  paintBanner();
  void reading;
}

function paintBanner() {
  const banner = document.getElementById('end-banner');
  if (!voyage.won) {
    banner.hidden = true;
    return;
  }
  banner.hidden = false;
  banner.textContent = voyage.won === 'oil'
    ? 'FOUR CASKS LANDED · VOYAGE PAID'
    : voyage.won === 'lost'
      ? 'WICK HULLED · R SAILS AGAIN'
      : 'CINNABAR STRIKES HER COLOURS';
}

function writeHud() {
  const reading = readingOf();
  const trade = cargoTradesAgainstSpeed(reading.tons);
  const crew = crewTradesAgainstGuns(reading.kn, voyage.hands.guns, voyage.hands.sails);
  const range = arcYards(voyage.hands.guns, voyage.hold.powder);
  setText('wind-readout', `WIND ${windName(voyage.windFrom)} ${reading.kn > 0 ? voyage.windKn.toFixed(0) : 0} KN`);
  setText('point-of-sail', reading.name);
  setText('speed-readout', `${reading.kn.toFixed(1)} KN`);
  setText('helm-readout', 'HELM ANSWERS');
  const point = document.getElementById('point-of-sail');
  point.className = reading.name === 'IN IRONS' ? 'irons' : reading.name === 'BEAM REACH' ? 'beam' : 'reach';
  setText('crew-sails', String(voyage.hands.sails));
  setText('crew-guns', String(voyage.hands.guns));
  setText('crew-pumps', String(voyage.hands.pumps));
  setText('crew-tradeoff', `Hands on sails buy speed. Hands on guns cut reload to ${crew.reloadNow.toFixed(1)}s and stretch the arc.`);
  setText('crew-compare', `Now ${reading.kn.toFixed(1)} kn. Shift ${Math.min(6, Math.max(0, voyage.hands.sails - 4))} hands to guns: reload ${crew.reloadIfShifted.toFixed(1)}s, less sail.`);
  setText('cargo-oil', String(voyage.hold.oil));
  setText('cargo-soot', String(voyage.hold.soot));
  setText('cargo-powder', String(voyage.hold.powder));
  setText('cargo-nails', String(voyage.hold.nails));
  const bite = (trade.lost / Math.max(0.25, 1 - trade.lost)) * 7.8;
  setText('cargo-weight', `${trade.tons.toFixed(1)} t · −${bite.toFixed(1)} kn ON THE BEAM`);
  setText('cargo-tradeoff', `Weight knocks speed off the hull. Powder ${voyage.hold.powder} lengthens the arc to ${range} yd.`);
  setText('cargo-coin', `COIN ${voyage.coin}`);
  setText('hull-num', String(Math.round(voyage.hull)));
  document.getElementById('hull-fill').style.width = `${Math.max(0, voyage.hull)}%`;
  const flagship = foes.find((foe) => foe.id === 'cinnabar');
  setText('foe-hull', flagship ? `${Math.round(flagship.hull)}` : '0');
  setText('broadside-readout', voyage.reload > 0.05 ? `RELOAD ${voyage.reload.toFixed(1)}s` : `BROADSIDE READY · ${range} YD`);
  setText('swell-note', 'SWELL LIFTS THE HULL · THE HELM STAYS YOURS');
  const quay = nearestQuay(voyage.x, voyage.y);
  setText('quay-hint', voyage.docked ? 'E casts off.' : quay ? `${quay.name} in reach · E docks` : 'Soot Quay west · Glass Cay east · Wick Bar north');
  writeTrade(reading, range);
  const win = document.getElementById('win-line');
  if (voyage.won === 'cinnabar') win.textContent = 'WON · Cinnabar struck';
  else if (voyage.won === 'oil') win.textContent = 'WON · 4 oil landed';
  else win.textContent = `WIN · sink Cinnabar, or land 4 oil · ${voyage.oilLanded}/4`;
}

function writeTrade(reading, range) {
  const dock = document.getElementById('trade-dock');
  if (!voyage.docked) {
    dock.hidden = true;
    return;
  }
  dock.hidden = false;
  const place = places.find((item) => item.id === voyage.docked);
  setText('quay-name', place ? place.name : 'QUAY');
  setText('trade-speed', `${reading.kn.toFixed(1)} kn alongside · arc ${range} yd · oil landed ${voyage.oilLanded}/4`);
}

function bindTrade() {
  document.getElementById('cast-off').addEventListener('click', toggleDock);
  for (const id of ['oil', 'soot', 'powder', 'nails']) {
    document.getElementById(`sell-${id}`).addEventListener('click', () => {
      const sold = sellGood(voyage.hold, voyage.coin, id, voyage.oilLanded);
      voyage.hold = sold.hold;
      voyage.coin = sold.coin;
      voyage.oilLanded = sold.landed;
      checkWin();
    });
    document.getElementById(`buy-${id}`).addEventListener('click', () => {
      const bought = buyGood(voyage.hold, voyage.coin, id);
      voyage.hold = bought.hold;
      voyage.coin = bought.coin;
    });
  }
}

function setText(id, text) {
  const node = document.getElementById(id);
  if (node) node.textContent = text;
}

startLampblack();

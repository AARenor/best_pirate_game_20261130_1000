// Boot, the sailing loop, trade, the win, and the stills used for screenshots.

import { createChartSea, quayAt, clampToChart } from './chart-sea.js';
import { createWindField, windAt, advanceWind, pointOfSail } from './wind-field.js';
import { createSailHelm, stepSailHelm, seedWake, knotsOf } from './sail-helm.js';
import { createSwell, stepSwell, swellVisualOffset } from './swell.js';
import { createCannonArc, aimArc, fireCannon, fireAt, stepCannon, ballPosition, arcReach } from './cannon-arc.js';
import { createCargoTrade, tradeGood, canLandLedger } from './cargo-trade.js';
import { createCrewRoster, shiftCrew } from './crew-roster.js';
import { createEnemySails, createPicket, stepEnemySails, enemyWantsShot, horizonSail } from './enemy-sails.js';
import { createHelmInput, takeEdges } from './helm-input.js';
import { drawChartedSea, unprojectSea, horizonPoint } from './render-sea.js';
import { drawWake, drawShipUnderSail, drawEnemySail, drawHorizonSail, drawPicketSail } from './render-ships.js';
import { drawCannonArcOnWater, drawFlight, drawSeaLabels, paintLabel, syncCrewPanel, syncCargoPanel, syncWindRose, syncSwellNote, syncQuayHint, drawChartMinimap } from './render-hud.js';
import { createSeaAudio, ensureAudio, humWind, playCannonBoom } from './sea-audio.js';

const params = new URLSearchParams(window.location.search);
const shotName = params.get('shot');
const practice = params.get('practice') === '1';

const canvas = document.getElementById('charted-sea');
const ctx = canvas.getContext('2d');
const input = createHelmInput(canvas);
const audio = createSeaAudio();

function freshState() {
  return {
    sea: createChartSea(),
    wind: createWindField(),
    ship: createSailHelm(),
    swell: createSwell(),
    cannon: createCannonArc(),
    cargo: createCargoTrade(),
    crew: createCrewRoster(),
    enemy: createEnemySails(),
    picket: createPicket(),
    mode: 'title',
    dock: null,
    ended: false,
    kick: 0,
    statusClock: 0,
    clock: 0,
  };
}

let state = freshState();

function fitStage() {
  const fit = Math.min(window.innerWidth / 1280, window.innerHeight / 800);
  document.getElementById('stage').style.setProperty('--fit', String(fit));
}

function showTrade(open) {
  document.getElementById('trade-dock').hidden = !open;
  if (!open) return;
  const island = state.dock;
  document.getElementById('trade-title').textContent = island ? island.name : 'QUAY';
  const copper = document.getElementById('trade-copper');
  copper.textContent = island && island.sells.includes('copper') ? 'Buy copper' : 'Sell copper';
  document.getElementById('trade-powder').disabled = !(island && island.sells.includes('powder'));
  document.getElementById('trade-timber').disabled = !(island && island.sells.includes('timber'));
  document.getElementById('trade-salt').disabled = !(island && island.buys.includes('salt'));
  document.getElementById('trade-ledger').disabled = !canLandLedger(state.cargo, island);
}

function takeHelm() {
  if (state.mode === 'title') {
    state.mode = 'play';
    document.getElementById('title-card').hidden = true;
    ensureAudio(audio);
  }
}

function finish(title, detail, won) {
  if (state.ended) return;
  state.ended = true;
  state.mode = won ? 'won' : 'lost';
  document.getElementById('end-title').textContent = title;
  document.getElementById('end-detail').textContent = detail;
  document.getElementById('end-card').hidden = false;
  document.getElementById('trade-dock').hidden = true;
  if (won) window.__wonAt = state.clock;
}

function restart() {
  const kept = state.input;
  state = freshState();
  state.input = kept;
  state.mode = 'play';
  document.getElementById('title-card').hidden = true;
  document.getElementById('end-card').hidden = true;
  document.getElementById('trade-dock').hidden = true;
}

function bindPanels() {
  const pairs = [
    ['sails-more', 'sails', 1],
    ['sails-less', 'sails', -1],
    ['guns-more', 'guns', 1],
    ['guns-less', 'guns', -1],
    ['repair-more', 'repair', 1],
    ['repair-less', 'repair', -1],
  ];
  for (const [id, station, dir] of pairs) {
    document.getElementById(id).addEventListener('click', () => shiftCrew(state.crew, station, dir));
  }
  document.getElementById('take-helm').addEventListener('click', takeHelm);
  document.getElementById('sail-again').addEventListener('click', restart);
  document.getElementById('trade-close').addEventListener('click', () => {
    state.mode = 'play';
    showTrade(false);
  });
  document.getElementById('trade-salt').addEventListener('click', () => tradeGood(state.cargo, state.dock, 'salt', false));
  document.getElementById('trade-powder').addEventListener('click', () => tradeGood(state.cargo, state.dock, 'powder', true));
  document.getElementById('trade-timber').addEventListener('click', () => tradeGood(state.cargo, state.dock, 'timber', true));
  document.getElementById('trade-copper').addEventListener('click', () => {
    const buying = state.dock && state.dock.sells.includes('copper');
    tradeGood(state.cargo, state.dock, 'copper', buying);
    showTrade(true);
  });
  document.getElementById('trade-ledger').addEventListener('click', () => {
    if (!canLandLedger(state.cargo, state.dock)) return;
    state.cargo.copper -= 4;
    finish('The ledger is landed', 'Port Caldera has the copper. Marrow keeps the Reach.', true);
  });
}

function applyAim(edges) {
  const onSea = state.input.aimX > 268 && state.input.aimX < 1012 && state.input.aimY > 64 && state.input.aimY < 748;
  if (state.input.pointer && onSea) {
    const world = unprojectSea(state.input.aimX, state.input.aimY, state.ship);
    state.cannon.aimX = world.x;
    state.cannon.aimY = world.y;
  }
  if (edges.slew || edges.rangeNudge) {
    const dx = state.cannon.aimX - state.ship.x;
    const dy = state.cannon.aimY - state.ship.y;
    let bearing = Math.atan2(dx, dy);
    let range = Math.hypot(dx, dy) || 180;
    bearing += edges.slew * 0.14;
    range = Math.max(80, range + edges.rangeNudge * 28);
    state.cannon.aimX = state.ship.x + Math.sin(bearing) * range;
    state.cannon.aimY = state.ship.y + Math.cos(bearing) * range;
  }
}

function openQuay() {
  const quay = quayAt(state.sea, state.ship.x, state.ship.y);
  if (!quay) return;
  state.dock = quay;
  state.mode = 'trade';
  showTrade(true);
}

function step(dt) {
  state.clock += dt;
  advanceWind(state.wind, dt);
  stepSwell(state.swell, dt);
  if (state.mode !== 'play') return;
  const wind = windAt(state.wind, state.ship.x, state.ship.y);
  stepSailHelm(state.ship, state.input, wind, state.crew, state.cargo, dt);
  const held = clampToChart(state.sea, state.ship.x, state.ship.y);
  state.ship.x = held.x;
  state.ship.y = held.y;
  stepEnemySails(state.enemy, state.ship, dt);
  if (enemyWantsShot(state.enemy, state.ship)) {
    fireAt(state.cannon, state.enemy, state.ship, 9);
    state.enemy.reload = 2.7;
    playCannonBoom(audio);
  }
  stepCannon(state.cannon, dt, state.enemy, state.ship);
  if (state.ship.hitStun <= 0 && state.crew.repair > 0 && state.cargo.timber >= 1 && state.ship.hull < 100) {
    state.ship.repairCharge += state.crew.repair * dt;
    if (state.ship.repairCharge >= 5) {
      state.ship.repairCharge = 0;
      state.cargo.timber -= 1;
      state.ship.hull = Math.min(100, state.ship.hull + 16);
    }
  }
  state.kick *= Math.pow(0.04, dt);
  if (state.enemy.hull <= 0) {
    finish('Vellum strikes her colours', 'The lateen sail is down. The Copper Reach is yours.', true);
  } else if (state.ship.hull <= 0) {
    finish('The Reach takes Marrow', 'Hull gone. Sail again and keep a hand on the guns.', false);
  }
}

function draw() {
  const wind = windAt(state.wind, state.ship.x, state.ship.y);
  const windFar = windAt(state.wind, state.ship.x + 180, state.ship.y + 520);
  const point = pointOfSail(state.ship.heading, wind.from);
  drawChartedSea(ctx, state.sea, state.ship, state.swell, wind, windFar);
  drawWake(ctx, state.ship);
  const reach = arcReach(state.cargo.powder, state.crew.guns);
  const far = Math.hypot(state.enemy.x - state.ship.x, state.enemy.y - state.ship.y) > 500;
  const horizon = horizonSail(state.enemy, state.picket, state.ship);
  const hp = horizonPoint(horizon.x, horizon.y, state.ship);
  drawHorizonSail(ctx, horizon.kind, hp.x, hp.y);
  paintLabel(ctx, horizon.label, hp.x + 86, hp.y - 28, 20, '#fff6e4');
  drawPicketSail(ctx, state.picket, state.ship);
  if (!far) drawEnemySail(ctx, state.enemy, state.ship, true);
  const bob = swellVisualOffset(state.swell) + state.kick * 7;
  const shipPoint = drawShipUnderSail(ctx, state.ship, wind.from, bob);
  const arc = aimArc(state.ship, state.cannon, reach);
  drawCannonArcOnWater(ctx, arc.points, state.ship);
  const flying = state.cannon.balls[0];
  drawFlight(ctx, flying ? ballPosition(flying) : null, state.cannon.splashes, state.cannon.marks, state.ship);
  paintLabel(ctx, `${knotsOf(state.ship.speed).toFixed(1)} KN`, shipPoint.x - 96, shipPoint.y + 28, 20, '#ffe1a8');
  syncCrewPanel(state.crew, point, state.ship.trim, state.cargo);
  syncCargoPanel(state.cargo, reach);
  syncWindRose(wind, point, state.ship);
  syncSwellNote(state.ship, state.enemy);
  syncQuayHint(state.mode === 'trade' ? state.dock : quayAt(state.sea, state.ship.x, state.ship.y));
  drawChartMinimap(document.getElementById('chart-minimap'), state.sea, state.ship, state.enemy);
  humWind(audio, wind.knots);
  state.statusClock += 1;
  if (state.statusClock % 30 === 0) {
    document.getElementById('status').textContent =
      `${point.name}, ${knotsOf(state.ship.speed).toFixed(1)} knots, Vellum ${Math.ceil(state.enemy.hull)}`;
  }
}

function onEdges(edges) {
  if (edges.mute) {
    audio.muted = !audio.muted;
    return;
  }
  if (edges.restart) {
    restart();
    return;
  }
  if (state.mode === 'title' && (edges.confirm || edges.fire)) {
    takeHelm();
    return;
  }
  if (edges.pause && (state.mode === 'play' || state.mode === 'paused')) {
    state.mode = state.mode === 'paused' ? 'play' : 'paused';
    return;
  }
  if (edges.crew === 1) shiftCrew(state.crew, 'sails', 1);
  if (edges.crew === 2) shiftCrew(state.crew, 'guns', 1);
  if (edges.crew === 3) shiftCrew(state.crew, 'repair', 1);
  if (edges.trade) {
    if (state.mode === 'trade') {
      state.mode = 'play';
      showTrade(false);
    } else if (state.mode === 'play') openQuay();
  }
  applyAim(edges);
  if (edges.fire && state.mode === 'play') {
    ensureAudio(audio);
    const ball = fireCannon(state.cannon, state.ship, state.cargo, state.crew);
    if (ball) {
      state.kick = 1;
      playCannonBoom(audio);
    }
  }
}

function practiceHelm() {
  const desired = Math.atan2(state.enemy.x - state.ship.x, state.enemy.y - state.ship.y);
  let diff = desired - state.ship.heading;
  while (diff > Math.PI) diff -= Math.PI * 2;
  while (diff < -Math.PI) diff += Math.PI * 2;
  state.input.left = diff < -0.08;
  state.input.right = diff > 0.08;
  state.input.trimIn = true;
  state.cannon.aimX = state.enemy.x;
  state.cannon.aimY = state.enemy.y;
  const dist = Math.hypot(state.enemy.x - state.ship.x, state.enemy.y - state.ship.y);
  if (dist < arcReach(state.cargo.powder, state.crew.guns) && state.cannon.reload <= 0) {
    state.input.fireEdge = true;
  }
}

function stageCopperReachShot(name) {
  state.mode = 'play';
  document.getElementById('title-card').hidden = true;
  document.getElementById('end-card').hidden = true;
  if (name === 'cover') {
    state.ship.heading = 0.04;
    state.ship.trim = 1;
    state.ship.speed = 14;
    state.cargo.powder = 6;
    state.crew.sails = 3;
    state.crew.guns = 5;
    state.crew.repair = 1;
    state.cannon.aimX = state.ship.x + 420;
    state.cannon.aimY = state.ship.y + 30;
    state.picket.x = 460;
    state.picket.y = 740;
    state.enemy.x = 1280;
    state.enemy.y = 1500;
    state.sea.islands[2].x = 1760;
    state.sea.islands[2].y = 880;
    const coverArc = aimArc(state.ship, state.cannon, arcReach(state.cargo.powder, state.crew.guns));
    state.cannon.balls.push({ points: coverArc.points, t: 0.38, damage: 16, fromPlayer: true });
    state.cannon.splashes.push({ x: coverArc.aim.x, y: coverArc.aim.y, life: 0.9 });
    seedWake(state.ship);
  } else if (name === 'trade') {
    state.ship.x = 1020;
    state.ship.y = 460;
    state.ship.heading = -0.35;
    state.cargo.salt = 8;
    state.cargo.copper = 4;
    state.cargo.powder = 6;
    state.dock = state.sea.islands[0];
    state.mode = 'trade';
    showTrade(true);
    seedWake(state.ship);
    state.cannon.aimX = state.enemy.x;
    state.cannon.aimY = state.enemy.y;
  } else if (name === 'explore') {
    state.ship.x = 1540;
    state.ship.y = 800;
    state.ship.heading = 1.15;
    state.ship.trim = 0.7;
    state.wind.time = 6;
    state.cannon.aimX = state.ship.x + 80;
    state.cannon.aimY = state.ship.y + 420;
    seedWake(state.ship);
  } else if (name === 'broadside') {
    state.ship.x = 980;
    state.ship.y = 700;
    state.ship.heading = 0.2;
    state.ship.hull = 84;
    state.cargo.powder = 5;
    state.crew.guns = 4;
    state.enemy.x = 1420;
    state.enemy.y = 760;
    state.enemy.heading = 2.5;
    state.enemy.hull = 62;
    state.cannon.aimX = state.enemy.x;
    state.cannon.aimY = state.enemy.y;
    const arc = aimArc(state.ship, state.cannon, arcReach(state.cargo.powder, state.crew.guns));
    state.cannon.balls.push({ points: arc.points, t: 0.48, damage: 18, fromPlayer: true });
    state.cannon.splashes.push({ x: 1190, y: 860, life: 0.75 });
    state.cannon.marks.push({ x: state.enemy.x, y: state.enemy.y, text: '-18', life: 0.85 });
    seedWake(state.ship);
  }
}

function loop(now) {
  const dt = Math.min(0.05, (now - loop.last) / 1000 || 0.016);
  loop.last = now;
  if (practice && state.mode === 'play') practiceHelm();
  const edges = takeEdges(input);
  onEdges(edges);
  step(dt);
  draw();
  if (practice && state.ended) window.__practiceDone = state.mode;
  requestAnimationFrame(loop);
}
loop.last = performance.now();

fitStage();
window.addEventListener('resize', fitStage);
bindPanels();
state.input = input;

if (shotName) {
  stageCopperReachShot(shotName);
  draw();
  requestAnimationFrame(() => {
    draw();
    requestAnimationFrame(() => {
      draw();
      window.__shotReady = true;
    });
  });
} else {
  if (practice) {
    state.mode = 'play';
    document.getElementById('title-card').hidden = true;
  }
  requestAnimationFrame(loop);
}

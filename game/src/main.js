// Saltwind — The Gilded Tide.
// One chart, two sails, a wind that veers, a hold that trades speed for gold, and a
// rival whose broadside is telegraphed on the water. All files are local and static.

import { createChart, nearestPort } from './world.js';
import { WindField } from './wind.js';
import { SailingShip } from './ship.js';
import { CannonBattery } from './cannons.js';
import { CrewAndHold } from './crew.js';
import { renderChart, renderChartFurniture } from './render.js';
import { HUD } from './hud.js';
import { SeaSounds } from './audio.js';


const chart = createChart(42);
const canvas = document.getElementById('sea');
const ctx = canvas.getContext('2d');
const hud = new HUD(chart);
const sounds = new SeaSounds();
const view = { w: 1280, h: 720, dpr: 1 };

const wind = new WindField(7);
const ship = new SailingShip({ x: 1120, y: 1200, heading: -0.42, trim: 0.76, name: 'THE WANDFALL', seed: 2 });
const rival = new SailingShip({ x: 1380, y: 980, heading: 2.3, trim: 0.7, hull: 6, name: 'THE MANTIS', enemy: true, seed: 5 });
const crew = new CrewAndHold();
const battery = new CannonBattery(5);
const shotStock = { value: crew.shot };
const shotLog = { hits: 0, goldAtStart: crew.gold };

const keys = new Set();
const pointer = { x: view.w * 0.62, y: view.h * 0.32, worldX: 0, worldY: 0, active: false };
const camera = { x: 0, y: 0, shakeX: 0, shakeY: 0 };

let elapsed = 0;
let lastFrame = performance.now();
let finished = false;
let portOpen = false;
let nearPort = false;
let rivalWarning = 0;
let warningFired = true;
let rivalReload = 3.6;
const timeLimit = 120;
const scene = new URLSearchParams(location.search).get('scene') || '';

function resize() {
  view.w = window.innerWidth;
  view.h = window.innerHeight;
  view.dpr = Math.min(1.5, window.devicePixelRatio || 1);
  canvas.width = Math.round(view.w * view.dpr);
  canvas.height = Math.round(view.h * view.dpr);
  canvas.style.width = `${view.w}px`;
  canvas.style.height = `${view.h}px`;
}

function updateCamera() {
  camera.x = ship.x - view.w * 0.42;
  camera.y = ship.y - view.h * 0.53;
  camera.shakeX = (Math.random() - 0.5) * battery.shake;
  camera.shakeY = (Math.random() - 0.5) * battery.shake;
}

function pointerToWorld() {
  pointer.worldX = pointer.x + camera.x;
  pointer.worldY = pointer.y + camera.y;
}

function addWake(shipRef, count) {
  for (let i = 0; i < count; i++) {
    shipRef.wake.push({
      x: shipRef.x - Math.cos(shipRef.heading) * (42 + i * 12),
      y: shipRef.y - Math.sin(shipRef.heading) * (42 + i * 12),
      life: 0.9 - i * 0.045,
    });
  }
}

function setupScene(name) {
  if (name === 'voyage') {
    ship.x = 1120; ship.y = 1200; ship.speed = 6.4;
    rival.x = 1380; rival.y = 980; rival.hull = 6;
    battery.setAim(rival.x + 12, rival.y + 8);
    addWake(ship, 24);
    hud.log('Rival sail to the east. Golden arc shows where the shot will fall.');
    hud.log('Cargo and crew aboard; helm answers to A and D.');
  } else if (name === 'broadsides') {
    ship.x = 1120; ship.y = 1200; ship.speed = 5.8;
    rival.x = 1275; rival.y = 1105; rival.hull = 4;
    battery.setAim(rival.x, rival.y);
    battery.reload = 0;
    for (let i = 0; i < 3; i++) {
      battery.shots.push({
        sx: ship.x + 14, sy: ship.y - 14,
        tx: rival.x + (i - 1) * 11, ty: rival.y + (i - 1) * 8,
        t: 0.42 + i * 0.16, duration: 1, height: 82, enemy: false, onImpact: null,
      });
    }
    battery.effects.push({ type: 'splash', x: rival.x - 25, y: rival.y + 22, life: 0.85, radius: 30, enemy: false });
    battery.effects.push({ type: 'flash', x: ship.x + 18, y: ship.y - 12, life: 0.55, radius: 34 });
    battery.shake = 5;
    addWake(ship, 20);
    hud.log('Broadside! Two shot struck home — the Mantis reeled.');
    hud.log('Gunners reload; their crimson arc is still on the water.');
  } else if (name === 'port') {
    ship.x = 972; ship.y = 1152; ship.speed = 0.8; ship.heading = -1.1;
    rival.x = 1320; rival.y = 930; rival.hull = 6;
    battery.setAim(rival.x, rival.y);
    portOpen = true;
    crew.gold = 74;
    addWake(ship, 14);
    hud.log('Brass Quay. Spice sells high where the traders know the price.');
    hud.log('Buy shot before you close with the Mantis.');
  } else if (name === 'victory') {
    ship.x = 1210; ship.y = 1160; ship.speed = 3.6;
    rival.x = 1320; rival.y = 1060; rival.hull = 0; rival.sinking = true; rival.sinkTimer = 0.8;
    battery.setAim(rival.x, rival.y);
    battery.effects.push({ type: 'splash', x: rival.x, y: rival.y, life: 0.9, radius: 38, enemy: false });
    addWake(ship, 22);
    hud.log('The Mantis strikes her colours. The tide is ours.');
    hud.showResult(true, { hits: 6, gold: crew.gold, time: '0:42' });
    finished = true;
  }
}

function fireBroadside() {
  if (finished || portOpen || ship.sinking) return;
  const fired = battery.fire(ship, { x: battery.aim.x, y: battery.aim.y }, shotStock, crew.reloadSeconds(), (damage) => {
    rival.damage(damage);
    shotLog.hits += damage;
    if (rival.hull <= 0 && !finished) {
      finished = true;
      sounds.bell();
      hud.showResult(true, { hits: shotLog.hits, gold: crew.gold, time: hud.formatTime(elapsed) });
    }
  });
  if (fired) {
    crew.shot = shotStock.value;
    sounds.cannon();
    hud.log(`Broadside away. ${crew.shot} shot left in the racks.`);
    if (crew.shot === 0) hud.toast('Shot racks empty — trade at Brass Quay');
  } else if (battery.reload > 0) {
    hud.toast(`Guns reloading · ${battery.reload.toFixed(1)}s`);
  } else {
    hud.toast('No shot left — put in at Brass Quay');
  }
}

function update(dt) {
  wind.update(dt);
  const helm = (keys.has('KeyD') || keys.has('ArrowRight') ? 1 : 0) - (keys.has('KeyA') || keys.has('ArrowLeft') ? 1 : 0);
  const trimInput = (keys.has('KeyW') || keys.has('ArrowUp') ? 1 : 0) - (keys.has('KeyS') || keys.has('ArrowDown') ? 1 : 0);
  ship.trim = Math.max(0.1, Math.min(1, ship.trim + trimInput * dt * 0.42));
  ship.update(dt, wind, chart, helm, crew.sailorBonus(), crew.massDrag());

  if (!rival.sinking) {
    const dx = rival.x - ship.x;
    const dy = rival.y - ship.y;
    const range = Math.hypot(dx, dy);
    // The Mantis holds a station off the starboard bow and backs off when
    // the player closes, so she stays a readable sail on the horizon.
    const targetX = range < 260 ? rival.x + dx : ship.x + 280;
    const targetY = range < 240 ? rival.y + dy : ship.y - 135;
    rival.steerToward(targetX, targetY, dt, 4.15);
    if (rivalReload <= 0 && rivalWarning <= 0 && !portOpen) {
      rivalWarning = 1.25;
      warningFired = false;
      hud.log('Rival sloop is swinging her guns to bear.');
    }
    if (rivalWarning > 0) {
      rivalWarning -= dt;
      if (rivalWarning <= 0 && !warningFired) {
        battery.rivalFire(rival, ship);
        warningFired = true;
        rivalReload = 3.3;
        sounds.cannon();
      }
    }
  }

  battery.update(dt, rival, ship, (damage) => {
    ship.damage(damage);
    sounds.splash();
    hud.log('Their shot walked across the deck. Hold steady.');
    if (ship.hull <= 0 && !finished) {
      finished = true;
      hud.showResult(false, { hits: shotLog.hits, gold: crew.gold, time: hud.formatTime(elapsed) });
    }
  });
  updateCamera();
  pointerToWorld();
  if (!pointer.active) battery.setAim(rival.x, rival.y);
  else battery.setAim(pointer.worldX, pointer.worldY);

  const port = nearestPort(chart, ship.x, ship.y);
  nearPort = port.distance < 165;
  elapsed += dt;
  if (!finished && elapsed >= timeLimit) {
    finished = true;
    hud.showResult(false, { hits: shotLog.hits, gold: crew.gold, time: '2:00' });
  }
}

function drawFrame() {
  updateCamera();
  renderChart(ctx, chart, camera, view, elapsed);
  ctx.setTransform(view.dpr, 0, 0, view.dpr, 0, 0);
  ctx.translate(-camera.x + camera.shakeX, -camera.y + camera.shakeY);

  if (rivalWarning > 0 && !scene) battery.drawWarning(ctx, rival, ship, elapsed);
  if (!finished || scene === 'voyage' || scene === 'port') {
    battery.drawAim(ctx, ship, elapsed, battery.ready && crew.shot >= 3,
      `FALL OF SHOT · ${Math.round(Math.hypot(battery.aim.x - ship.x, battery.aim.y - ship.y) / 10)} CABLES`);
  }
  battery.drawShots(ctx);
  rival.draw(ctx, elapsed, { label: true });
  ship.draw(ctx, elapsed, { label: true });
  renderChartFurniture(ctx, view, wind, elapsed);
}

function frame(now) {
  const dt = Math.min(0.05, Math.max(0, (now - lastFrame) / 1000));
  lastFrame = now;
  if (scene) {
    updateCamera();
    pointerToWorld();
    battery.aim.x = rival.x + (scene === 'victory' ? 0 : 8);
    battery.aim.y = rival.y + 8;
    // The staged charts hold their instant still, so every screenshot is reproducible.
    hud.update({ ship, rival, crew, wind, battery, elapsed, timeLimit, nearPort, portOpen, rivalWarning }, 0);
    drawFrame();
    requestAnimationFrame(frame);
    return;
  }
  if (!finished || keys.size) update(dt);
  else updateCamera();
  hud.update({ ship, rival, crew, wind, battery, elapsed, timeLimit, nearPort, portOpen, rivalWarning }, dt);
  drawFrame();
  requestAnimationFrame(frame);
}

window.addEventListener('resize', resize);
window.addEventListener('keydown', (event) => {
  if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(event.code)) event.preventDefault();
  keys.add(event.code);
  sounds.unlock();
  if (event.repeat || scene || finished) return;
  if (event.code === 'Space') fireBroadside();
  if (event.code === 'KeyE') {
    if (nearPort) {
      portOpen = !portOpen;
      hud.toast(portOpen ? 'Alongside Brass Quay' : 'Cast off from Brass Quay');
    } else hud.toast('No quay within reach');
  }
  const stationMap = { Digit1: 'gunners', Digit2: 'gunners', Digit3: 'sailors', Digit4: 'sailors', Digit5: 'traders', Digit6: 'traders' };
  if (stationMap[event.code]) {
    const message = crew.assign(stationMap[event.code]);
    if (message) hud.log(message);
  }
});
window.addEventListener('keyup', (event) => keys.delete(event.code));
canvas.addEventListener('pointermove', (event) => {
  pointer.x = event.clientX;
  pointer.y = event.clientY;
  pointer.active = true;
  pointerToWorld();
  battery.setAim(pointer.worldX, pointer.worldY);
});
canvas.addEventListener('pointerdown', (event) => {
  sounds.unlock();
  pointer.x = event.clientX;
  pointer.y = event.clientY;
  pointer.active = true;
  pointerToWorld();
  battery.setAim(pointer.worldX, pointer.worldY);
  if (event.button === 0) fireBroadside();
});
document.querySelectorAll('.trade').forEach((button) => {
  button.addEventListener('click', () => {
    const kind = button.dataset.trade;
    if (kind === 'close') {
      portOpen = false;
      hud.log('Cast off. Sheet home and away.');
      return;
    }
    hud.log(crew.trade(kind, ship));
    shotStock.value = crew.shot;
    sounds.bell();
  });
});
document.getElementById('restart').addEventListener('click', () => location.reload());

resize();
if (scene) setupScene(scene);
else {
  battery.setAim(rival.x, rival.y);
  hud.log('Rival sail on the eastern horizon. Three guns to a broadside.');
}
updateCamera();
pointerToWorld();
hud.update({ ship, rival, crew, wind, battery, elapsed, timeLimit, nearPort, portOpen, rivalWarning }, 0);
requestAnimationFrame(frame);

// A small inspection hook for the maker's browser play-test; it changes no game state.
window.__saltwind = {
  ship, rival, crew, battery, wind, camera,
  redraw: () => drawFrame(),
  state: () => ({ elapsed, finished, portOpen, nearPort, shot: crew.shot, hull: ship.hull, rivalHull: rival.hull, hits: shotLog.hits }),
};

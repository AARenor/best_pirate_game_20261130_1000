// Saltcrown's helm: input, the game clock and the loop that draws chart and ledger together.
import { createWind, advanceWind, windDrive } from './wind.js';
import { createPlayerShip, createRaiders, stepPlayerShip, stepRaiders } from './ship.js';
import { createWorld, toScreen, toWorld, drawSea } from './sea.js';
import { createGuns, pointGuns, fireCannons, enemyVolley, advanceCannons, drawAimingArc, drawShells } from './combat.js';
import { createEconomy, cargoWeight, buyGood, sellGood, hireSailor, repairHull } from './trade.js';
import { cacheDom, logEvent, updateHud, renderPortModal, showEnding } from './hud.js';
import { drawMinimap } from './minimap.js';
import { createAudio } from './audio.js';

const canvas = document.getElementById('sea');
const ctx = canvas.getContext('2d');
const frame = document.getElementById('frame');
const dom = cacheDom();
const audio = createAudio();
const keys = Object.create(null);

let state = freshState();
let lastFrame = performance.now();
let hudClock = 0;

function freshState() {
  const world = createWorld();
  const player = createPlayerShip();
  return {
    world, player, raiders: createRaiders(), wind: createWind(), guns: createGuns(), econ: createEconomy(),
    cam: { x: player.x, y: player.y }, input: { left: false, right: false },
    elapsed: 0, timeLeft: 120, seals: 0, events: ['Cast off from Gullhaven. Three raiders carry the chart.'],
    logDirty: true, started: false, ended: false, won: false, dockedPort: null,
    driveHint: 'Trim to the wind for speed',
  };
}

function resize() {
  const scale = Math.min(window.innerWidth / 1280, window.innerHeight / 720);
  frame.style.transform = `scale(${scale})`;
}

function begin() {
  if (state.started) return;
  state.started = true;
  dom.intro.classList.add('hidden');
  logEvent(state, 'The helm answers. Seek the raiders.');
}

function restart() {
  dom.endcard.classList.add('hidden');
  dom.portmodal.classList.add('hidden');
  state = freshState();
  begin();
  logEvent(state, 'A fresh voyage begins at Gullhaven.');
}

function onImpact(shell) {
  const guns = state.guns;
  if (shell.from === 'player') {
    let struck = false;
    for (const raider of state.raiders) {
      if (!raider.alive) continue;
      if (Math.hypot(raider.x - shell.tx, raider.y - shell.ty) < 58) {
        raider.hp -= shell.power;
        struck = true;
        guns.hits++;
        guns.hitFlash = 0.2;
        guns.hitLabels.push({ x: raider.x, y: raider.y - 8, t: 0, text: raider.hp <= 0 ? 'STRIKE!' : `HIT · ${Math.round(shell.power)}`, strike: raider.hp <= 0 });
        audio.hit();
        if (raider.hp <= 0) {
          raider.alive = false;
          state.seals++;
          state.econ.gold += 18;
          logEvent(state, `${raider.name} strikes her colours! War seal ${state.seals}/3.`);
          audio.bell();
        } else {
          logEvent(state, `${raider.name} takes a hit — ${Math.max(0, Math.round(raider.hp))} hull.`);
        }
        break;
      }
    }
    if (!struck) logEvent(state, 'Shot falls short — adjust the arc.');
  } else if (Math.hypot(state.player.x - shell.tx, state.player.y - shell.ty) < 56) {
    state.player.hull = Math.max(0, state.player.hull - shell.power);
    guns.shake = 9;
    guns.hitFlash = 0.24;
    guns.hitLabels.push({ x: state.player.x, y: state.player.y - 8, t: 0, text: 'HULL HIT', strike: true });
    logEvent(state, `Raider fire aboard! Hull ${Math.round(state.player.hull)}%.`);
    audio.hit();
    if (state.player.hull <= 0) finish(false);
  }
}

function finish(won) {
  state.ended = true;
  state.won = won;
  state.dockedPort = null;
  dom.portmodal.classList.add('hidden');
  showEnding(state, dom, won);
  audio.bell();
}

function dock() {
  let best = null;
  let bestDist = Infinity;
  for (const port of state.world.ports) {
    const d = Math.hypot(port.x - state.player.x, port.y - state.player.y);
    if (d < 130 && d < bestDist) { best = port; bestDist = d; }
  }
  if (!best) { logEvent(state, 'No harbour within hailing distance.'); return; }
  state.dockedPort = best;
  dom.portmodal.classList.remove('hidden');
  renderPortModal(state, dom);
  audio.coin();
}

function modalAction(action) {
  const econ = state.econ;
  const port = state.dockedPort;
  if (!port) return;
  if (action === 'repair') {
    if (repairHull(econ, state.player)) logEvent(state, `Hull mended at ${port.name}.`);
  } else if (action === 'deliver') {
    if (port.name === 'Gullhaven' && state.seals >= 3) { finish(true); return; }
  } else if (action.startsWith('buy-')) {
    if (buyGood(econ, action.slice(4), port)) logEvent(state, `Bought cargo at ${port.name}.`);
  } else if (action.startsWith('sell-')) {
    if (sellGood(econ, action.slice(5), port)) logEvent(state, `Sold cargo at ${port.name}.`);
  } else if (action.startsWith('hire-')) {
    if (hireSailor(econ, action.slice(5))) logEvent(state, `A new sailor joins the crew.`);
  } else return;
  audio.coin();
  renderPortModal(state, dom);
}

function update(dt) {
  const { player, raiders, wind, guns, world } = state;
  state.elapsed += dt;
  advanceWind(wind, dt, state.elapsed);
  const load = cargoWeight(state.econ);
  state.input.left = !!keys.a || !!keys.arrowleft;
  state.input.right = !!keys.d || !!keys.arrowright;
  if (keys.w || keys.arrowup) player.trim = Math.min(1, player.trim + dt * 0.7);
  if (keys.s || keys.arrowdown) player.trim = Math.max(0, player.trim - dt * 0.7);
  const drive = stepPlayerShip(player, wind, state.input, load, state.econ.crew, dt, world);
  if (drive.off > 2.35) state.driveHint = 'In irons — bear away and set sails';
  else if (player.trim < drive.bestTrim - 0.15) state.driveHint = 'Hoist the sails into the wind';
  else if (player.trim > drive.bestTrim + 0.2) state.driveHint = 'Ease the sheets — too much canvas';
  else if (drive.trimFit > 0.85) state.driveHint = 'Drawing fine — close-hauled speed';
  else state.driveHint = 'Wind on the beam — mind the helm';
  stepRaiders(raiders, player, dt, (enemy, target) => enemyVolley(enemy, target, guns));
  advanceCannons(guns, dt, onImpact);
  state.timeLeft -= dt;
  if (state.timeLeft <= 0) { state.timeLeft = 0; finish(false); return; }
  state.cam.x += (player.x - state.cam.x) * Math.min(1, dt * 3.5);
  state.cam.y += (player.y - state.cam.y) * Math.min(1, dt * 3.5);
  const near = world.ports.find((p) => Math.hypot(p.x - player.x, p.y - player.y) < 130);
  if (near && state.seals >= 3 && near.name === 'Gullhaven') state.objectiveHint = 'Chart aboard — press E at Gullhaven';
  else state.objectiveHint = '';
  if (keys.space) {
    let target = null;
    let dmin = 370;
    for (const raider of raiders) {
      if (!raider.alive) continue;
      const d = Math.hypot(raider.x - player.x, raider.y - player.y);
      if (d < dmin) { target = raider; dmin = d; }
    }
    if (target) pointGuns(guns, target.x + Math.cos(target.heading) * target.speed * 0.32, target.y + Math.sin(target.heading) * target.speed * 0.32, player);
    fireCannons(guns, player, state.econ.crew, audio, 1);
  }
}

function draw() {
  ctx.clearRect(0, 0, 1280, 720);
  ctx.save();
  const shake = state.guns.shake;
  if (shake > 0) ctx.translate((Math.random() - 0.5) * shake, (Math.random() - 0.5) * shake);
  drawSea(ctx, state.cam, state.world, state.player, state.raiders, state.guns, state.wind, state.elapsed);
  const aim = toScreen(state.cam, state.guns.aim.x, state.guns.aim.y);
  const ship = toScreen(state.cam, state.player.x, state.player.y);
  ctx.save();
  ctx.beginPath(); ctx.rect(0, 168, 1280, 508); ctx.clip();
  drawAimingArc(ctx, ship, aim, state.guns.cooldown <= 0, state.elapsed);
  drawShells(ctx, state.guns, (x, y) => toScreen(state.cam, x, y));
  ctx.restore();
  ctx.restore();
  drawMinimap(state);
}

function loop(now) {
  const dt = Math.min(0.05, Math.max(0, (now - lastFrame) / 1000));
  lastFrame = now;
  if (state.started && !state.ended && !state.dockedPort) update(dt);
  draw();
  hudClock += dt;
  if (hudClock > 0.08) { updateHud(state, dom); hudClock = 0; }
  requestAnimationFrame(loop);
}

window.addEventListener('resize', resize);
resize();

window.addEventListener('keydown', (event) => {
  const key = event.code === 'Space' ? 'space' : event.key.toLowerCase();
  keys[key] = true;
  if (['space', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'].includes(key)) event.preventDefault();
  if (key === 'enter' && !state.started) begin();
  else if (key === 'r' && state.ended) restart();
  else if (key === 'm') audio.toggle();
  else if (key === 'e') {
    if (state.dockedPort) { state.dockedPort = null; dom.portmodal.classList.add('hidden'); }
    else if (state.started && !state.ended) dock();
  }
});
window.addEventListener('keyup', (event) => { keys[event.code === 'Space' ? 'space' : event.key.toLowerCase()] = false; });
canvas.addEventListener('mousemove', (event) => {
  const rect = canvas.getBoundingClientRect();
  const sx = (event.clientX - rect.left) * (1280 / rect.width);
  const sy = (event.clientY - rect.top) * (720 / rect.height);
  const worldPoint = toWorld(state.cam, sx, sy);
  pointGuns(state.guns, worldPoint.x, worldPoint.y, state.player);
});
canvas.addEventListener('mousedown', () => {
  if (state.started && !state.ended && !state.dockedPort) fireCannons(state.guns, state.player, state.econ.crew, audio, 1);
});
dom.start.addEventListener('click', begin);
dom.again.addEventListener('click', restart);
dom.leaveport.addEventListener('click', () => { state.dockedPort = null; dom.portmodal.classList.add('hidden'); });
dom.marketrows.addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) modalAction(b.dataset.act); });
dom.crewrows.addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) modalAction(b.dataset.act); });
dom.deliver.addEventListener('click', () => modalAction('deliver'));

// The same scenes the game plays through, exposed so screenshots can be taken of real renders.
window.__saltcrown = {
  get state() { return state; },
  begin, restart, dock, fire: () => fireCannons(state.guns, state.player, state.econ.crew, audio, 1),
  setScene(name) {
    state = freshState();
    dom.endcard.classList.add('hidden');
    dom.portmodal.classList.add('hidden');
    begin();
    const { player, raiders, guns } = state;
    if (name === 'cover') {
      player.x = 1830; player.y = 980; player.heading = 0.42; player.speed = 72; player.trim = 0.85;
      raiders[0].x = 2080; raiders[0].y = 880; raiders[0].hp = 34; raiders[0].heading = 2.7;
      state.seals = 1; state.timeLeft = 96;
      state.events = ['Red Gull sighted to windward', 'Broadside primed — brass arc on the water', 'War seal 1/3 secured'];
      state.cam.x = player.x; state.cam.y = player.y;
      pointGuns(guns, raiders[0].x, raiders[0].y, player);
      fireCannons(guns, player, state.econ.crew, audio, 1);
      guns.shells.forEach((shell) => { shell.t = 0.38; });
      guns.cooldown = 0.42;
      guns.hitLabels.push({ x: raiders[0].x - 12, y: raiders[0].y - 12, t: 0.12, text: 'HIT · 11', strike: false });
      guns.splashes.push({ x: 2040, y: 930, t: 0.28, from: 'player' });
    } else if (name === 'battle') {
      player.x = 2200; player.y = 1450; player.heading = 0.3; player.speed = 61; player.trim = 0.75; player.hull = 72;
      raiders[2].x = 2390; raiders[2].y = 1320; raiders[2].hp = 26; raiders[2].heading = 2.4;
      raiders[0].alive = false; raiders[1].alive = false;
      state.seals = 2; state.timeLeft = 48;
      state.events = ['Iron Marina closes from the east', 'Two seals secured — one raider left', 'Gunners report a solid hit'];
      state.cam.x = player.x; state.cam.y = player.y;
      pointGuns(guns, raiders[2].x, raiders[2].y, player);
      fireCannons(guns, player, state.econ.crew, audio, 1);
      guns.shells.forEach((shell) => { shell.t = 0.3; });
      guns.cooldown = 0.36;
      guns.hitLabels.push({ x: raiders[2].x - 10, y: raiders[2].y - 14, t: 0.06, text: 'HIT · 11', strike: false });
      guns.splashes.push({ x: 2385, y: 1326, t: 0.35, from: 'player' });
      guns.splashes.push({ x: 2260, y: 1490, t: 0.6, from: 'enemy' });
    } else if (name === 'port') {
      const port = state.world.ports[1];
      player.x = port.x + 35; player.y = port.y + 20; player.speed = 0; player.trim = 0.5;
      state.seals = 1; state.timeLeft = 112;
      state.econ.gold = 92;
      state.econ.cargo.rum = 4; state.econ.cargo.spice = 3;
      state.cam.x = player.x; state.cam.y = player.y;
      state.events = ['Made fast at Marrouq', 'Spice chests fetch a fine price here'];
      dock();
    } else if (name === 'victory') {
      state.seals = 3; state.timeLeft = 64;
      state.raiders.forEach((r) => { r.alive = false; });
      state.guns.shotsFired = 9; state.guns.hits = 7; state.econ.gold = 114;
      state.player.x = 1500; state.player.y = 1120; state.player.speed = 0;
      state.cam.x = state.player.x; state.cam.y = state.player.y;
      state.events = ['Three raiders lie beneath the tide', 'The stolen chart is secured', 'Gullhaven ahead — the voyage is won'];
      finish(true);
    }
    updateHud(state, dom);
  },
};

requestAnimationFrame(loop);

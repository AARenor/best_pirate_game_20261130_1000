// Blacktide Run: helm, game clock and the loop that joins chart, ships, guns and ledger.
import { createWind, advanceWind, describeWindPoint } from './wind.js';
import { createPlayerShip, createRaiders, stepPlayerShip, stepRaiders, drawShip, drawWake, drawShipLabel } from './ships.js';
import { createChartWorld, toScreen, toWorld, drawSky, drawChart, VIEW_W, VIEW_H, SEA_BOTTOM } from './chart.js';
import { createGuns, pointGuns, fireCannons, enemyVolley, advanceCannons, drawAimingArc, drawShells, drawHitLabels } from './gunnery.js';
import { drawSurvey } from './survey.js';
import { createEconomy, loadFactor, buyCargo, sellCargo, hireCrew, repairHull, crewTotal } from './economy.js';
import { cacheDom, logEvent, updateHud, renderPortModal, showEnding } from './hud.js';
import { createAudio } from './audio.js';

const canvas = document.getElementById('sea');
const ctx = canvas.getContext('2d');
const frame = document.getElementById('frame');
const dom = cacheDom();
const audio = createAudio();
const keys = Object.create(null);

const surveyCtx = document.getElementById('survey').getContext('2d');
let state = freshState();
let lastFrame = performance.now();
let hudTimer = 0;
let pointer = null;

function freshState() {
  const world = createChartWorld();
  const player = createPlayerShip();
  return {
    world, player, raiders: createRaiders(), wind: createWind(), guns: createGuns(), econ: createEconomy(),
    cam: { x: player.x, y: player.y }, seals: 0, timeLeft: 110, elapsed: 0,
    events: ['Cast off from Gullhaven. Three privateers hold the chart.'],
    logDirty: true, started: false, ended: false, dockedPort: null,
    callout: { text: '', life: 0 }, drive: { quality: 1, trimFit: 1 },
  };
}

function resize() {
  const scale = Math.min(window.innerWidth / VIEW_W, window.innerHeight / VIEW_H);
  frame.style.transform = `scale(${scale})`;
}
function setCallout(text, life = 1.7) { state.callout = { text, life }; }

function begin() {
  if (state.started) return;
  state.started = true;
  dom.intro.classList.add('hidden');
  setCallout('RAIDERS AHEAD', 2.4);
  logEvent(state, 'Helm answers. Seek the raiders on the horizon.');
}

function restart() {
  dom.endcard.classList.add('hidden');
  dom.portmodal.classList.add('hidden');
  state = freshState();
  begin();
  lastFrame = performance.now();
}

function finish(won) {
  if (state.ended) return;
  state.ended = true;
  state.dockedPort = null;
  dom.portmodal.classList.add('hidden');
  showEnding(state, dom, won);
  if (won) setCallout('THE CHART IS HOME!', 3);
  audio.bell();
}

function dock() {
  if (state.ended) return;
  let nearest = null, best = Infinity;
  for (const port of state.world.ports) {
    const d = Math.hypot(port.x - state.player.x, port.y - state.player.y);
    if (d < 160 && d < best) { nearest = port; best = d; }
  }
  if (!nearest && state.seals >= 3) {
    nearest = { name: 'Pilot Boat', note: 'A harbour pilot comes alongside to carry the chart to Gullhaven.', prices: { rum: 12, spice: 24, silk: 40 } };
  }
  if (!nearest) { logEvent(state, 'No harbour within hailing distance.'); return; }
  state.dockedPort = nearest;
  dom.portmodal.classList.remove('hidden');
  renderPortModal(state, dom);
  audio.coin();
}

function portAction(action) {
  const econ = state.econ, port = state.dockedPort;
  if (!port) return;
  if (action === 'repair') {
    if (repairHull(econ, state.player)) logEvent(state, `Hull mended at ${port.name}.`);
  } else if (action === 'deliver') {
    if (state.seals >= 3 && (port.name === 'Gullhaven' || port.name === 'Pilot Boat')) { finish(true); return; }
  } else if (action.startsWith('buy-')) {
    if (buyCargo(econ, port, action.slice(4))) logEvent(state, `Bought goods at ${port.name}.`);
  } else if (action.startsWith('sell-')) {
    if (sellCargo(econ, port, action.slice(5))) logEvent(state, `Sold goods at ${port.name}.`);
  } else if (action.startsWith('hire-')) {
    if (hireCrew(econ, action.slice(5))) logEvent(state, 'A new hand joins the crew.');
  }
  audio.coin();
  renderPortModal(state, dom);
}

function nearestRaider(maxRange = 820) {
  let target = null, best = maxRange;
  for (const raider of state.raiders) {
    if (!raider.alive) continue;
    const d = Math.hypot(raider.x - state.player.x, raider.y - state.player.y);
    if (d < best) { best = d; target = raider; }
  }
  return target;
}

function autoAim() {
  const target = nearestRaider();
  if (!target) return;
  const lead = state.player.speed / 140;
  pointGuns(state.guns, target.x + Math.cos(target.heading) * target.speed * lead, target.y + Math.sin(target.heading) * target.speed * lead);
}

function shoot() {
  if (state.ended || state.dockedPort || !state.started) return;
  if (!pointer) autoAim();
  const dx = state.guns.aim.x - state.player.x, dy = state.guns.aim.y - state.player.y;
  const range = Math.hypot(dx, dy);
  if (range > 680) {
    const scale = 680 / range;
    pointGuns(state.guns, state.player.x + dx * scale, state.player.y + dy * scale);
  }
  if (fireCannons(state.guns, state.player, state.econ.crew, audio, state.guns.aim)) {
    setCallout('BROADSIDE!', .9);
  }
}

function onImpact(shell) {
  const guns = state.guns;
  if (shell.from === 'player') {
    let struck = false;
    for (const raider of state.raiders) {
      if (!raider.alive) continue;
      if (Math.hypot(raider.x - shell.tx, raider.y - shell.ty) < 104) {
        raider.hp -= shell.power;
        struck = true; guns.strikes++;
        guns.hitFlash = .25;
        guns.hits.push({ x: raider.x, y: raider.y, t: 0, text: raider.hp <= 0 ? 'RAIDER SUNK!' : `HIT · ${Math.round(shell.power)}`, strike: raider.hp <= 0 });
        audio.hit();
        if (raider.hp <= 0) {
          raider.alive = false;
          state.seals++;
          state.econ.gold += 20;
          state.player.hull = Math.min(100, state.player.hull + 10);
          setCallout(raider.name.toUpperCase() + ' STRIKES!', 2.1);
          logEvent(state, `${raider.name} strikes her colours — sea seal ${state.seals}/3.`);
        } else {
          logEvent(state, `${raider.name} takes ${Math.round(shell.power)} damage.`);
        }
        break;
      }
    }
    if (!struck) logEvent(state, 'Shot falls wide — walk the arc onto the sail.');
  } else if (Math.hypot(state.player.x - shell.tx, state.player.y - shell.ty) < 38) {
    state.player.hull = Math.max(0, state.player.hull - shell.power);
    guns.shake = 10;
    guns.hits.push({ x: state.player.x, y: state.player.y, t: 0, text: 'HULL HIT!', strike: true });
    logEvent(state, `Enemy fire aboard — hull ${Math.round(state.player.hull)}%.`);
    audio.hit();
    if (state.player.hull <= 0) finish(false);
  }
}

function update(dt) {
  const { player, raiders, wind, guns, world } = state;
  state.elapsed += dt;
  advanceWind(wind, dt);
  if (state.callout.life > 0) state.callout.life -= dt;
  if (state.dockedPort) return;

  const input = {
    turn: (keys.d || keys.arrowright ? 1 : 0) - (keys.a || keys.arrowleft ? 1 : 0),
    trimUp: !!(keys.w || keys.arrowup), trimDown: !!(keys.s || keys.arrowdown),
  };
  state.drive = stepPlayerShip(player, wind, input, loadFactor(state.econ), state.econ.crew, dt);
  if (!pointer) autoAim();
  stepRaiders(raiders, player, dt, (enemy, target) => enemyVolley(enemy, target, guns));
  advanceCannons(guns, dt, onImpact);
  state.timeLeft -= dt;
  if (state.timeLeft <= 0) { state.timeLeft = 0; finish(false); return; }
  state.cam.x += (player.x - state.cam.x) * Math.min(1, dt * 4);
  state.cam.y += (player.y - state.cam.y) * Math.min(1, dt * 4);
}

function drawCompass(ctx, wind, drive) {
  const x = 632, y = 520;
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = 'rgba(10,29,41,.85)';
  ctx.strokeStyle = '#f4c04a'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.arc(0, 0, 35, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  ctx.rotate(wind.dir);
  ctx.strokeStyle = '#f4c04a'; ctx.lineWidth = 5;
  ctx.beginPath(); ctx.moveTo(-23, 0); ctx.lineTo(23, 0); ctx.stroke();
  ctx.fillStyle = '#f4e3bd';
  ctx.beginPath(); ctx.moveTo(26, 0); ctx.lineTo(13, -9); ctx.lineTo(13, 9); ctx.closePath(); ctx.fill();
  ctx.restore();
  ctx.font = 'bold 13px "Trebuchet MS", sans-serif';
  ctx.fillStyle = '#f4e3bd';
  ctx.textAlign = 'center';
  ctx.fillText(describeWindPoint(wind, state.player.heading, drive.quality).toUpperCase(), x, y + 51);
  ctx.textAlign = 'left';
}
function draw() {
  ctx.clearRect(0, 0, VIEW_W, VIEW_H);
  ctx.save();
  drawSky(ctx, state.wind, state.player, state.raiders, state.elapsed);
  drawChart(ctx, state.cam, state.world, state.elapsed);

  const project = (x, y) => toScreen(state.cam, x, y);
  for (const raider of state.raiders) {
    if (!raider.alive) continue;
    const p = project(raider.x, raider.y);
    if (p.x < -100 || p.x > VIEW_W + 100 || p.y < 190 || p.y > SEA_BOTTOM) continue;
    drawWake(ctx, p.x, p.y, raider.heading, raider.speed, state.elapsed);
    drawShip(ctx, p.x, p.y, raider.heading, raider.kind, 1.12, state.elapsed);
    drawShipLabel(ctx, p.x, p.y - 72, `${raider.name.toUpperCase()} · ${Math.max(0, Math.round(raider.hp))} HP`, '#ffdba0');
  }

  const pp = project(state.player.x, state.player.y);
  drawWake(ctx, pp.x, pp.y, state.player.heading, state.player.speed, state.elapsed);
  drawShip(ctx, pp.x, pp.y, state.player.heading, 0, 1.25, state.elapsed);
  drawShipLabel(ctx, pp.x, pp.y + 66, 'MARROW WREN · UNDER SAIL', '#f4e3bd');

  ctx.save();
  ctx.beginPath(); ctx.rect(0, 190, VIEW_W, SEA_BOTTOM - 190); ctx.clip();
  const aim = project(state.guns.aim.x, state.guns.aim.y);
  drawAimingArc(ctx, pp, aim, state.guns.cooldown <= 0, state.elapsed);
  drawShells(ctx, state.guns, project);
  drawHitLabels(ctx, state.guns.hits, project);
  ctx.restore();
  drawCompass(ctx, state.wind, state.drive);

  if (state.callout.life > 0 && state.started) {
    const alpha = Math.min(1, state.callout.life * 2);
    ctx.save(); ctx.globalAlpha = alpha;
    ctx.font = 'bold 26px "Trebuchet MS", sans-serif';
    ctx.textAlign = 'center'; ctx.lineWidth = 8; ctx.strokeStyle = '#102b37';
    ctx.strokeText(state.callout.text, 640, 252);
    ctx.fillStyle = '#f4c04a';
    ctx.fillText(state.callout.text, 640, 252);
    ctx.textAlign = 'left'; ctx.restore();
  }
  drawSurvey(surveyCtx, state);
  ctx.restore();
}

function loop(now) {
  const dt = Math.min(.05, (now - lastFrame) / 1000 || 0);
  if (state.started && !state.ended && !state.dockedPort) update(dt);
  else if (state.started) {
    state.elapsed += dt;
    advanceCannons(state.guns, dt, onImpact);
    if (state.callout.life > 0) state.callout.life -= dt;
  }
  draw();
  hudTimer += dt;
  if (hudTimer > .08) { updateHud(state, dom, state.drive); hudTimer = 0; }
  requestAnimationFrame(loop);
}

function onPointer(event) {
  const rect = canvas.getBoundingClientRect();
  const sx = (event.clientX - rect.left) / rect.width * VIEW_W;
  const sy = (event.clientY - rect.top) / rect.height * VIEW_H;
  pointer = toWorld(state.cam, sx, sy);
  pointGuns(state.guns, pointer.x, pointer.y);
}

function applyScene(scene) {
  begin();
  state.callout = { text: '', life: 0 };
  const player = state.player;
  const target = state.raiders[0];
  if (scene === 'port') {
    player.x = state.world.ports[0].x - 40;
    player.y = state.world.ports[0].y - 40;
    state.econ.gold = 124;
    state.dockedPort = state.world.ports[0];
    dom.portmodal.classList.remove('hidden');
    renderPortModal(state, dom);
    logEvent(state, 'Cargo tallied: rum, spice and silk ready to trade.');
  } else {
    player.x = 1580; player.y = 1120; player.heading = -0.5;
    player.trim = .78; player.speed = 46;
    state.cam.x = player.x; state.cam.y = player.y;
    // Stage a three-sail chase so the cover proves the game at a glance.
    const positions = [[1800, 1050], [1400, 1070], [1620, 970]];
    state.raiders.forEach((raider, i) => {
      raider.x = positions[i][0]; raider.y = positions[i][1];
      raider.heading = Math.atan2(player.y - raider.y, player.x - raider.x);
      raider.speed = 34;
    });
    pointGuns(state.guns, target.x + 120, target.y + 24);
    if (scene !== 'victory') pointer = { x: state.guns.aim.x, y: state.guns.aim.y };
    logEvent(state, 'Three privateers sighted — guns trained on Iron Gull.');
    logEvent(state, 'Wind on the beam. Canvas drawing well.');
    logEvent(state, 'Cast off from Gullhaven. Three privateers hold the chart.');
    if (scene === 'broadside') {
      state.raiders[1].hp = 46;
      state.guns.hits.push({ x: target.x, y: target.y, t: .18, text: 'HIT · 30', strike: false });
      state.guns.shells.push({ from: 'player', sx: player.x, sy: player.y, tx: target.x, ty: target.y, t: .36, duration: .8, power: 30, arc: .8 });
      // The hit marker and shell speak for the broadside; no centre-screen caption here.
    } else if (scene === 'victory') {
      for (const raider of state.raiders) raider.alive = false;
      state.seals = 3;
      state.timeLeft = 41;
      state.guns.shots = 17;
      state.guns.strikes = 11;
      logEvent(state, 'All three raiders sunk — the chart is recovered!');
      finish(true);
    }
  }
  updateHud(state, dom, state.drive);
}

window.addEventListener('resize', resize);
window.addEventListener('keydown', (e) => {
  keys[e.key.toLowerCase()] = true;
  if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(e.key.toLowerCase())) e.preventDefault();
  if (e.key === 'Enter' && !state.started) begin();
  if (e.key.toLowerCase() === 'm') audio.toggle();
  if (e.key.toLowerCase() === 'r' && state.ended) restart();
  if (e.key.toLowerCase() === 'e') {
    if (state.dockedPort) { dom.portmodal.classList.add('hidden'); state.dockedPort = null; }
    else dock();
  }
  if (e.code === 'Space') shoot();
});
window.addEventListener('keyup', (e) => { keys[e.key.toLowerCase()] = false; });
canvas.addEventListener('mousemove', onPointer);
canvas.addEventListener('mousedown', (e) => { onPointer(e); shoot(); });
dom.start.addEventListener('click', begin);
dom.again.addEventListener('click', restart);
dom.leaveport.addEventListener('click', () => { dom.portmodal.classList.add('hidden'); state.dockedPort = null; });
dom.deliver.addEventListener('click', () => portAction('deliver'));
dom.portmodal.addEventListener('click', (e) => {
  const action = e.target && e.target.dataset ? e.target.dataset.action : null;
  if (action) portAction(action);
});

// A small read-only instrument used when play-testing the helm from a browser console.
window.blacktideDebug = () => {
  const port = state.world.ports[0];
  return {
    x: state.player.x, y: state.player.y, heading: state.player.heading,
    speed: state.player.speed, trim: state.player.trim,
    port: { x: port.x, y: port.y }, seals: state.seals, timeLeft: state.timeLeft,
    shots: state.guns.shots, strikes: state.guns.strikes, aim: { ...state.guns.aim },
    raiders: state.raiders.map((r) => ({ name: r.name, x: r.x, y: r.y, hp: r.hp, alive: r.alive })),
    events: state.events.slice(-6),
  };
};

resize();
const scene = new URLSearchParams(location.search).get('scene');
if (scene) applyScene(scene);
requestAnimationFrame(loop);

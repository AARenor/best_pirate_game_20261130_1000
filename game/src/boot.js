// Boot and the one loop. Helm is read every frame. The swell is only drawn.

import { createReach, stepReach, tryDock, applyTrade } from './world.js';
import { createInput } from './input.js';
import { drawChartedSea } from './scene.js';
import { bindLedger, syncLedger } from './hud.js';
import { cannonReport, unlockAudio } from './audio.js';
import { stageShot } from './shots.js';
import { shiftCrew } from './crew.js';

const canvas = document.getElementById('charted-sea');
const ctx = canvas.getContext('2d');
const params = new URLSearchParams(window.location.search);
const shotName = params.get('shot');

let world = shotName ? stageShot(shotName) : createReach();
const input = createInput(canvas, () => ({ x: world.x, y: world.y }));

function fitStage() {
  const scale = Math.min(window.innerWidth / 1280, window.innerHeight / 720);
  document.documentElement.style.setProperty('--fit', String(scale));
}

function paint() {
  drawChartedSea(ctx, world);
  syncLedger(world);
}

function steerToward(placeId) {
  const place = world.places.find((item) => item.id === placeId);
  if (!place || world.won) return;
  const bearing = Math.atan2(place.y - world.y, place.x - world.x) * 180 / Math.PI;
  const wrapped = (bearing % 360 + 360) % 360;
  world.heading = wrapped;
  world.note = `Helm to ${place.name}`;
}

bindLedger(
  (action) => {
    unlockAudio();
    if (action === 'cast-off') {
      world.docked = null;
      world.note = 'Cast off';
    } else applyTrade(world, action);
    paint();
  },
  (toward) => {
    const said = shiftCrew(world.crew, toward);
    if (said) world.note = said;
    paint();
  },
  steerToward,
);

fitStage();
window.addEventListener('resize', fitStage);

if (shotName) {
  document.getElementById('hint').classList.add('hidden');
  paint();
  window.__shotReady = true;
} else {
  let last = performance.now();
  function frame(now) {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    const packet = input.read();
    if (packet.restart) {
      world = createReach();
    } else if (!world.won && !world.lost) {
      const before = world.projectiles.length;
      if (packet.dock) tryDock(world);
      stepReach(world, dt, packet);
      if (world.projectiles.length > before) {
        unlockAudio();
        cannonReport();
      }
    }
    paint();
    requestAnimationFrame(frame);
  }
  window.addEventListener('pointerdown', unlockAudio, { once: true });
  window.addEventListener('keydown', unlockAudio, { once: true });
  requestAnimationFrame(frame);
}

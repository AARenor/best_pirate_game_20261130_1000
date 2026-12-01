// Fixed frames of the real reach, so a screenshot is a state the game can be in.

import { fireCannon } from './cannon.js';
import { createReach, stepReach } from './world.js';

export function stageShot(name) {
  const world = createReach();
  if (name === 'windward') return stageWindward(world);
  if (name === 'ledger') return stageLedger(world);
  if (name === 'struck') return stageStruck(world);
  return stageBroadside(world);
}

function stageBroadside(world) {
  world.heading = 52;
  world.reload = 0;
  world.aim = { x: world.enemies[0].x, y: world.enemies[0].y, range: 494 };
  world.note = 'Starboard broadside. The arc is on the water.';
  world.x = 2000;
  world.y = 2000;
  world.enemies[0].x = 2435;
  world.enemies[0].y = 2203;
  world.enemies[0].heading = 200;
  world.enemies[1].x = 2160;
  world.enemies[1].y = 2420;
  world.enemies[1].heading = 170;
  world.aim = { x: world.enemies[0].x, y: world.enemies[0].y, range: 480 };
  world.note = 'Starboard broadside. The arc is on the water.';
  world.wake = trail(world, 52, 14);
  const said = fireCannon(world);
  if (said) world.note = said;
  const shot = world.projectiles[0];
  if (shot) {
    shot.t = 0.22;
    const u = shot.t / shot.life;
    shot.x = shot.fromX + (shot.aimX - shot.fromX) * u;
    shot.y = shot.fromY + (shot.aimY - shot.fromY) * u;
  }
  world.reload = 1.4;
  return world;
}

function stageWindward(world) {
  world.x = 2140;
  world.y = 2360;
  world.heading = 96;
  world.windFrom = 40;
  world.windKnots = 18;
  world.trim = 0.72;
  world.note = 'Wind has veered. Close-hauled for North Spit.';
  world.aim = { x: world.x + 280, y: world.y + 40, range: 280 };
  world.enemies[0].x = 2730;
  world.enemies[0].y = 2520;
  world.enemies[1].x = 2400;
  world.enemies[1].y = 2780;
  stepReach(world, 0.05, { helm: 0, trim: 0, fire: false, aim: null, crew: null });
  return world;
}

function stageLedger(world) {
  const spit = world.places.find((place) => place.id === 'spit');
  world.x = spit.x - 40;
  world.y = spit.y - 80;
  world.heading = 80;
  world.windFrom = 200;
  world.docked = 'spit';
  world.note = 'Alongside North Spit. Spice off, or powder on.';
  world.enemies[0].x = 2500;
  world.enemies[0].y = 2500;
  world.enemies[1].x = 2300;
  world.enemies[1].y = 3200;
  world.aim = { x: world.x + 200, y: world.y, range: 200 };
  return world;
}

function stageStruck(world) {
  stageBroadside(world);
  const nun = world.enemies[0];
  nun.hull = 0;
  nun.struck = true;
  world.won = true;
  world.winReason = 'The Cobalt Nun struck her colours.';
  world.gold = 320;
  world.note = world.winReason;
  world.projectiles = [];
  world.splashes = [{ x: nun.x - 20, y: nun.y - 10, age: 0.4, owner: 'player' }];
  return world;
}

function trail(world, heading, count) {
  const rad = heading * Math.PI / 180;
  const points = [];
  for (let i = count; i >= 1; i -= 1) {
    points.push({
      x: world.x - Math.cos(rad) * i * 28,
      y: world.y - Math.sin(rad) * i * 28,
    });
  }
  return points;
}

// One step of the reach: helm, wind, hold, guns, and the two ways to win.

import { wrapAngle } from './geom.js';
import { sailDriveFromWind, shiftWind } from './wind.js';
import { crewTotal, gunReloadSeconds, hireHand, repairPerSecond, sailHandsFactor, shiftCrew } from './crew.js';
import { buyPowder, sellSpice, speedFromHold, takeBell } from './cargo.js';
import { clampAim, enemyMayFire, fireCannon, stepProjectiles } from './cannon.js';
import { makePlaces, nearestPlace } from './chart.js';
import { makeEnemies } from './ships.js';

export function createReach() {
  return {
    time: 0,
    x: 2000,
    y: 2000,
    heading: 48,
    helm: 0,
    trim: 1,
    hull: 8,
    maxHull: 8,
    windFrom: 318,
    windKnots: 16,
    windTimer: 18,
    windSign: 1,
    crew: { sails: 5, guns: 4, repair: 1 },
    cargo: { spice: 9, timber: 6, powder: 4, silk: 3, bell: false },
    gold: 140,
    rounds: 16,
    reload: 0.4,
    reloadNeed: 2.1,
    aim: { x: 2360, y: 2290, range: 460 },
    enemies: makeEnemies(),
    places: makePlaces(),
    projectiles: [],
    splashes: [],
    docked: null,
    won: false,
    lost: false,
    winReason: '',
    note: 'Fair wind on the beam. The Cobalt Nun sits in the arc.',
    recoil: 0,
    wake: [],
    speedKnots: 7,
  };
}

export function stepReach(world, dt, input) {
  if (world.won || world.lost) return;
  const step = Math.min(dt, 0.05);
  world.time += step;
  if (!world.docked) {
    world.heading = wrapAngle(world.heading + input.helm * 78 * step);
    world.trim = clamp(world.trim + input.trim * step * 0.85, 0.25, 1);
  }
  const wind = sailDriveFromWind(world.heading, world.windFrom, world.trim);
  const hands = sailHandsFactor(world.crew);
  const hold = speedFromHold(world.cargo, crewTotal(world.crew));
  const knots = world.windKnots * wind.speedFactor * hands * hold.factor;
  const yardsPerSec = knots * 2000 / 3600;
  const rad = world.heading * Math.PI / 180;
  if (!world.docked) {
    world.x += Math.cos(rad) * yardsPerSec * step;
    world.y += Math.sin(rad) * yardsPerSec * step;
  }
  world.speedKnots = knots;
  world.reloadNeed = gunReloadSeconds(world.crew);
  world.reload = Math.max(0, world.reload - step);
  world.recoil = Math.max(0, world.recoil - step);
  if (world.hull > 0 && world.hull < world.maxHull) {
    world.hull = Math.min(world.maxHull, world.hull + repairPerSecond(world.crew) * step);
  }
  const veer = shiftWind(world, step);
  if (veer) world.note = veer;
  for (const enemy of world.enemies) {
    if (enemy.hull <= 0) continue;
    const er = enemy.heading * Math.PI / 180;
    enemy.x += Math.cos(er) * enemy.speed * step;
    enemy.y += Math.sin(er) * enemy.speed * step;
  }
  if (input.aim) world.aim = clampAim(world.x, world.y, input.aim.x, input.aim.y);
  if (input.fire) {
    const said = fireCannon(world);
    if (said) world.note = said;
  }
  if (input.crew === 'sails' || input.crew === 'guns') {
    const said = shiftCrew(world.crew, input.crew);
    if (said) world.note = said;
  }
  enemyMayFire(world, step);
  const hits = stepProjectiles(world, step);
  for (const hit of hits) {
    world.note = hit.hull <= 0 ? `${hit.name} is hulled` : `${hit.name} hit · hull ${Math.max(0, hit.hull)}`;
  }
  const nun = world.enemies.find((enemy) => enemy.id === 'nun');
  if (nun && nun.struck) {
    world.won = true;
    world.winReason = 'The Cobalt Nun struck her colours.';
    world.gold += 180;
  }
  if (world.hull <= 0) {
    world.hull = 0;
    world.lost = true;
    world.winReason = 'The Pewter Saint is hulled.';
  }
  world.wake.push({ x: world.x, y: world.y });
  if (world.wake.length > 16) world.wake.shift();
}

export function tryDock(world) {
  if (world.docked) {
    world.docked = null;
    world.note = 'Cast off';
    return;
  }
  const place = nearestPlace(world.x, world.y, world.places, 240);
  if (!place) {
    world.note = 'No cay close enough to dock';
    return;
  }
  world.docked = place.id;
  world.note = `Alongside ${place.name}`;
}

export function applyTrade(world, action) {
  const place = world.places.find((item) => item.id === world.docked);
  if (!place) return;
  if (action === 'sell-spice') {
    const tons = sellSpice(world.cargo, 4);
    if (tons <= 0) {
      world.note = 'No spice left to sell';
      return;
    }
    world.gold += tons * 18;
    world.note = `Sold ${tons}t spice. Less weight, more speed.`;
  } else if (action === 'buy-powder') {
    if (world.gold < 24) {
      world.note = 'Not enough gold for powder';
      return;
    }
    const tons = buyPowder(world.cargo, 2);
    if (tons <= 0) {
      world.note = 'The hold has no room';
      return;
    }
    world.gold -= 24;
    world.rounds += 6;
    world.note = 'Powder aboard. Guns are fed. Speed falls with the weight.';
  } else if (action === 'hire') {
    if (world.gold < 30) {
      world.note = 'Not enough gold to hire';
      return;
    }
    if (!hireHand(world.crew, 'guns')) {
      world.note = 'No berth left';
      return;
    }
    world.gold -= 30;
    world.note = 'A hand signed onto the guns. Rations add a little drag.';
  } else if (action === 'bell' && place.id === 'wreck') {
    if (takeBell(world.cargo)) world.note = 'The Bell is in the hold. East for Bell Cay.';
    else world.note = 'The Bell is already aboard';
  } else if (action === 'deliver' && place.id === 'cay') {
    if (!world.cargo.bell) {
      world.note = 'Fetch the Bell from the Marlin Wreck first';
      return;
    }
    world.won = true;
    world.winReason = 'The Bell is ashore at Bell Cay.';
    world.gold += 220;
  }
}

function clamp(value, lo, hi) {
  return Math.max(lo, Math.min(hi, value));
}

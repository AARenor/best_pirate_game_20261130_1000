// Helm, trim, and hull speed. The heading changes the same step the key is down.

import { pointOfSail } from './wind-field.js';
import { cargoWeight } from './cargo-trade.js';
import { sailCrewFactor } from './crew-roster.js';

export function hullSpeed(efficiency, trim, sailsCrew, weight) {
  const crewF = sailCrewFactor(sailsCrew);
  const weightF = 1 - Math.min(0.42, weight / 40);
  const trimF = 0.28 + 0.72 * trim;
  return 16.2 * efficiency * crewF * weightF * trimF;
}

export function knotsOf(speed) {
  return speed * 0.58;
}

export function createSailHelm() {
  return {
    name: 'Marrow',
    x: 1100,
    y: 520,
    heading: 0.02,
    trim: 0.94,
    speed: 9.5,
    helm: 0,
    hull: 100,
    maxHull: 100,
    wake: [],
    wakeClock: 0,
    hitStun: 0,
    repairCharge: 0,
  };
}

export function stepSailHelm(ship, held, wind, crew, cargo, dt) {
  const turn = (held.right ? 1 : 0) - (held.left ? 1 : 0);
  ship.helm = turn;
  ship.heading = wrapSigned(ship.heading + turn * 2.6 * dt);
  if (held.trimIn) ship.trim = Math.min(1, ship.trim + dt * 1.1);
  if (held.trimOut) ship.trim = Math.max(0.08, ship.trim - dt * 1.1);
  const point = pointOfSail(ship.heading, wind.from);
  const target = hullSpeed(point.efficiency, ship.trim, crew.sails, cargoWeight(cargo));
  ship.speed += (target - ship.speed) * Math.min(1, dt * 3.4);
  ship.x += Math.sin(ship.heading) * ship.speed * dt;
  ship.y += Math.cos(ship.heading) * ship.speed * dt;
  ship.wakeClock -= dt;
  if (ship.speed > 1.4 && ship.wakeClock <= 0) {
    ship.wake.push({ x: ship.x, y: ship.y, life: 1 });
    if (ship.wake.length > 16) ship.wake.shift();
    ship.wakeClock = 0.11;
  }
  for (const mark of ship.wake) mark.life -= dt * 0.38;
  ship.wake = ship.wake.filter((mark) => mark.life > 0);
  ship.hitStun = Math.max(0, ship.hitStun - dt);
  return point;
}

export function seedWake(ship) {
  ship.wake = [];
  for (let i = 1; i <= 7; i++) {
    ship.wake.push({
      x: ship.x - Math.sin(ship.heading) * i * 16,
      y: ship.y - Math.cos(ship.heading) * i * 16,
      life: 1 - i * 0.1,
    });
  }
}

function wrapSigned(rad) {
  let a = rad;
  while (a > Math.PI) a -= Math.PI * 2;
  while (a < -Math.PI) a += Math.PI * 2;
  return a;
}

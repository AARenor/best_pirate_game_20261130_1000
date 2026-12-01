// Wind and the sail drive it gives. A shift changes speed the same frame the helm moves.

import { angleDiff, compassName, wrapAngle } from './geom.js';

export function pointOfSail(heading, windFrom) {
  const offBow = Math.abs(angleDiff(heading, windFrom));
  if (offBow < 28) return { name: 'in irons', drive: 0.08 };
  if (offBow < 52) return { name: 'close-hauled', drive: 0.58 };
  if (offBow < 78) return { name: 'close reach', drive: 0.84 };
  if (offBow < 112) return { name: 'beam reach', drive: 1 };
  if (offBow < 150) return { name: 'broad reach', drive: 0.86 };
  return { name: 'running', drive: 0.7 };
}

export function sailDriveFromWind(heading, windFrom, trim) {
  const point = pointOfSail(heading, windFrom);
  const trimmed = 0.22 + 0.78 * trim;
  return { ...point, speedFactor: point.drive * trimmed, trim };
}

export function describeWind(heading, windFrom, windKnots, trim) {
  const drive = sailDriveFromWind(heading, windFrom, trim);
  const made = windKnots * drive.speedFactor;
  return {
    ...drive,
    line: `WIND ${windKnots.toFixed(0)} kn FROM ${compassName(windFrom)}`,
    sub: `${compassName(heading)} · ${drive.name} · ${made.toFixed(1)} kn from the wind`,
    made,
  };
}

export function shiftWind(world, dt) {
  world.windTimer -= dt;
  if (world.windTimer > 0) return null;
  world.windTimer = 22;
  const veer = world.windSign * (18 + (world.time * 13) % 16);
  world.windSign *= -1;
  world.windFrom = wrapAngle(world.windFrom + veer);
  world.windKnots = 12 + (Math.abs(Math.sin(world.time * 0.17)) * 8);
  const name = compassName(world.windFrom);
  return `Wind veers, now from ${name}`;
}

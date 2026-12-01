// The cannon arc is a curve on the water from the broadside to the aim point.

import { yardsBetween } from './geom.js';

export const MAX_RANGE = 520;
export const FLIGHT = 1.15;

export function clampAim(shipX, shipY, aimX, aimY) {
  const dx = aimX - shipX;
  const dy = aimY - shipY;
  const dist = Math.hypot(dx, dy) || 1;
  const range = Math.min(MAX_RANGE, Math.max(80, dist));
  return {
    x: shipX + (dx / dist) * range,
    y: shipY + (dy / dist) * range,
    range,
  };
}

export function arcPoints(shipX, shipY, aimX, aimY, samples) {
  const points = [];
  for (let i = 0; i <= samples; i += 1) {
    const t = i / samples;
    points.push({
      x: shipX + (aimX - shipX) * t,
      y: shipY + (aimY - shipY) * t,
      t,
    });
  }
  return points;
}

export function fireCannon(world) {
  if (world.reload > 0 || world.won || world.lost || world.docked) return null;
  if (world.rounds <= 0) return 'Powder locker empty';
  const aim = world.aim;
  if (!aim) return null;
  world.rounds -= 1;
  world.reload = world.reloadNeed;
  world.recoil = 0.28;
  world.projectiles.push({
    fromX: world.x,
    fromY: world.y,
    x: world.x,
    y: world.y,
    aimX: aim.x,
    aimY: aim.y,
    t: 0,
    life: FLIGHT,
    owner: 'player',
  });
  return 'Round shot away';
}

export function stepProjectiles(world, dt) {
  const hits = [];
  for (let i = world.projectiles.length - 1; i >= 0; i -= 1) {
    const shot = world.projectiles[i];
    shot.t += dt;
    const u = Math.min(1, shot.t / shot.life);
    shot.x = shot.fromX + (shot.aimX - shot.fromX) * u;
    shot.y = shot.fromY + (shot.aimY - shot.fromY) * u;
    if (u < 1) continue;
    world.projectiles.splice(i, 1);
    world.splashes.push({ x: shot.aimX, y: shot.aimY, age: 0, owner: shot.owner });
    if (shot.owner === 'player') {
      for (const enemy of world.enemies) {
        if (enemy.hull <= 0) continue;
        if (yardsBetween(shot.aimX, shot.aimY, enemy.x, enemy.y) <= 58 + world.crew.guns * 3) {
          const damage = world.crew.guns >= 4 ? 2 : 1;
          enemy.hull -= damage;
          hits.push({ name: enemy.name, damage, hull: enemy.hull });
          if (enemy.hull <= 0) {
            enemy.hull = 0;
            enemy.struck = true;
          }
        }
      }
    } else if (yardsBetween(shot.aimX, shot.aimY, world.x, world.y) < 70) {
      world.hull -= 1;
      hits.push({ name: 'Pewter Saint', damage: 1, hull: world.hull });
    }
  }
  for (let s = world.splashes.length - 1; s >= 0; s -= 1) {
    world.splashes[s].age += dt;
    if (world.splashes[s].age > 1.4) world.splashes.splice(s, 1);
  }
  return hits;
}

export function enemyMayFire(world, dt) {
  for (const enemy of world.enemies) {
    if (enemy.hull <= 0 || enemy.horizon) continue;
    enemy.reload -= dt;
    const dist = yardsBetween(world.x, world.y, enemy.x, enemy.y);
    if (enemy.reload > 0 || dist > 480) continue;
    enemy.reload = 5.2;
    world.projectiles.push({
      fromX: enemy.x,
      fromY: enemy.y,
      x: enemy.x,
      y: enemy.y,
      aimX: world.x,
      aimY: world.y,
      t: 0,
      life: 1.3,
      owner: 'enemy',
    });
  }
}

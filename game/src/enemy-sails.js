// Vellum, the lateen raider, and Quill, the lug picket that keeps a sail on the horizon.

export function createEnemySails() {
  return {
    name: 'Vellum',
    x: 1240,
    y: 1460,
    heading: Math.PI,
    hull: 100,
    maxHull: 100,
    reload: 0.8,
    speed: 7.4,
    hitStun: 0,
  };
}

export function createPicket() {
  return { name: 'Quill', x: 520, y: 1540, kind: 'lug' };
}

export function stepEnemySails(enemy, player, dt) {
  const desired = Math.atan2(player.x - enemy.x, player.y - enemy.y);
  let turn = desired - enemy.heading;
  while (turn > Math.PI) turn -= Math.PI * 2;
  while (turn < -Math.PI) turn += Math.PI * 2;
  const cap = 0.85 * dt;
  enemy.heading += Math.max(-cap, Math.min(cap, turn));
  enemy.x += Math.sin(enemy.heading) * enemy.speed * dt;
  enemy.y += Math.cos(enemy.heading) * enemy.speed * dt;
  if (enemy.x < 80) enemy.x = 80;
  if (enemy.x > 2120) enemy.x = 2120;
  if (enemy.y < 80) enemy.y = 80;
  if (enemy.y > 1540) enemy.y = 1540;
  enemy.reload -= dt;
  enemy.hitStun = Math.max(0, enemy.hitStun - dt);
}

export function enemyWantsShot(enemy, player) {
  const d = Math.hypot(player.x - enemy.x, player.y - enemy.y);
  return enemy.reload <= 0 && d < 250 && d > 50;
}

export function horizonSail(enemy, picket, player) {
  const d = Math.hypot(enemy.x - player.x, enemy.y - player.y);
  if (d > 500) return { x: enemy.x, y: enemy.y, kind: 'lateen', label: 'ENEMY SAIL' };
  return { x: picket.x, y: picket.y, kind: 'lug', label: 'ENEMY SAIL' };
}

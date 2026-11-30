// Sailing physics and the hand-drawn silhouettes of every hull on the chart.
import { windDrive, angleDifference } from './wind.js';

export function createPlayerShip() {
  return { x: 1540, y: 1180, heading: -0.7, speed: 0, trim: 0.7, hull: 100, maxHull: 100, name: 'Salt Wren', kind: 'wren' };
}

export function createRaiders() {
  return [
    { x: 2050, y: 850, homeX: 2050, homeY: 850, heading: 2.6, speed: 0, hp: 48, maxHp: 48, name: 'Red Gull', kind: 'sloop', fire: 1.4, alive: true, t: 0 },
    { x: 950, y: 1580, homeX: 950, homeY: 1580, heading: -1.2, speed: 0, hp: 56, maxHp: 56, name: 'Morrow Queen', kind: 'brig', fire: 2.4, alive: true, t: 1.7 },
    { x: 2540, y: 1720, homeX: 2540, homeY: 1720, heading: -2.3, speed: 0, hp: 64, maxHp: 64, name: 'Iron Marina', kind: 'galley', fire: 3.2, alive: true, t: 3.1 },
  ];
}

export function stepPlayerShip(ship, wind, input, load, crew, dt, world) {
  const drive = windDrive(wind, ship.heading, ship.trim);
  const helmPower = 1.35 + crew.helm * 0.22;
  const rudder = ((input.right ? 1 : 0) - (input.left ? 1 : 0));
  ship.heading += rudder * helmPower * (0.35 + Math.min(1, ship.speed / 75)) * dt;
  const sailPower = 78 * drive.drive * drive.trimFit * (0.78 + crew.hand * 0.09) * (0.55 + ship.trim * 0.6);
  const burden = 1 - Math.min(0.42, load * 0.026);
  const target = sailPower * burden;
  ship.speed += (target - ship.speed) * Math.min(1, dt * 1.25);
  if (ship.speed < 0) ship.speed = 0;
  ship.x += Math.cos(ship.heading) * ship.speed * dt;
  ship.y += Math.sin(ship.heading) * ship.speed * dt;
  ship.x = Math.max(60, Math.min(world.width - 60, ship.x));
  ship.y = Math.max(60, Math.min(world.height - 60, ship.y));
  return drive;
}

export function stepRaiders(raiders, player, dt, onEnemyFire) {
  for (const ship of raiders) {
    if (!ship.alive) continue;
    ship.t += dt;
    const dist = Math.hypot(player.x - ship.x, player.y - ship.y);
    let target;
    if (dist < 520) target = Math.atan2(player.y - ship.y, player.x - ship.x);
    else target = Math.atan2(ship.homeY + Math.sin(ship.t * 0.35) * 160 - ship.y, ship.homeX + Math.cos(ship.t * 0.28) * 190 - ship.x);
    const turn = angleDifference(target, ship.heading);
    ship.heading += Math.max(-1.1 * dt, Math.min(1.1 * dt, turn));
    ship.speed += ((dist < 520 ? 78 : 44) - ship.speed) * Math.min(1, dt * 0.8);
    ship.x += Math.cos(ship.heading) * ship.speed * dt;
    ship.y += Math.sin(ship.heading) * ship.speed * dt;
    ship.fire -= dt;
    if (dist < 390 && ship.fire <= 0) {
      ship.fire = 2.3 + Math.random() * 1.3;
      onEnemyFire(ship, player);
    }
  }
}

// Hulls are drawn from simple curves so each class has its own profile at a glance.
export function drawHull(ctx, x, y, heading, size, kind, t) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(heading + Math.PI / 2);
  const bob = Math.sin(t * 2.2 + x * 0.01) * 1.3;
  ctx.translate(0, bob);
  ctx.scale(size, size);
  ctx.fillStyle = 'rgba(0, 12, 20, .38)';
  ctx.beginPath(); ctx.ellipse(4, 8, 18, 28, 0, 0, 7); ctx.fill();

  const hullTop = kind === 'galley' ? '#9b5634' : kind === 'brig' ? '#7c4b33' : '#a4633b';
  ctx.fillStyle = hullTop;
  ctx.strokeStyle = '#e8c079';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(0, -30);
  ctx.bezierCurveTo(12, -21, 15, 8, 10, 25);
  ctx.quadraticCurveTo(0, 33, -10, 25);
  ctx.bezierCurveTo(-15, 8, -12, -21, 0, -30);
  ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.strokeStyle = 'rgba(60, 28, 18, .7)'; ctx.lineWidth = 0.8;
  for (let i = -18; i <= 18; i += 7) { ctx.beginPath(); ctx.moveTo(i - 4, -13); ctx.lineTo(i - 6, 15); ctx.stroke(); }

  const mast = kind === 'brig' ? 2 : 1;
  for (let m = 0; m < mast; m++) {
    const my = mast === 2 ? -11 + m * 20 : -2;
    ctx.strokeStyle = '#e9d7a5'; ctx.lineWidth = 1.4;
    ctx.beginPath(); ctx.moveTo(0, my + 13); ctx.lineTo(0, my - 15); ctx.stroke();
    if (kind === 'galley' || kind === 'wren') {
      ctx.fillStyle = kind === 'wren' ? '#f3e3b9' : '#d9d0ab';
      ctx.beginPath(); ctx.moveTo(1, my - 15); ctx.quadraticCurveTo(13, my, 4, my + 12); ctx.closePath(); ctx.fill();
      ctx.fillStyle = kind === 'wren' ? '#d6bd83' : '#b74936';
      ctx.beginPath(); ctx.moveTo(-1, my - 12); ctx.quadraticCurveTo(-9, my - 1, -2, my + 9); ctx.closePath(); ctx.fill();
    } else {
      ctx.fillStyle = m === 0 ? '#efe4c5' : '#dfd2aa';
      for (let s = 0; s < 2; s++) {
        const sy = my - 8 + s * 13;
        ctx.beginPath(); ctx.moveTo(-12, sy); ctx.quadraticCurveTo(0, sy - 4, 12, sy); ctx.lineTo(10, sy + 7); ctx.quadraticCurveTo(0, sy + 3, -10, sy + 7); ctx.closePath(); ctx.fill();
      }
    }
  }
  ctx.fillStyle = kind === 'wren' ? '#1c6367' : '#a13b32';
  ctx.beginPath(); ctx.moveTo(0, -29); ctx.lineTo(11, -25); ctx.lineTo(0, -20); ctx.closePath(); ctx.fill();
  ctx.restore();
}

export function drawWake(ctx, x, y, heading, speed, t) {
  if (speed < 8) return;
  ctx.save();
  ctx.strokeStyle = 'rgba(190, 244, 232, .45)';
  ctx.lineWidth = 1.4;
  for (let i = 0; i < 4; i++) {
    const back = 20 + i * 12 + ((t * 26) % 12);
    const spread = 5 + i * 3;
    const bx = x - Math.cos(heading) * back;
    const by = y - Math.sin(heading) * back;
    const px = -Math.sin(heading) * spread;
    const py = Math.cos(heading) * spread;
    ctx.globalAlpha = Math.max(0, 0.5 - i * 0.11) * Math.min(1, speed / 60);
    ctx.beginPath();
    ctx.moveTo(bx + px, by + py);
    ctx.quadraticCurveTo(bx - Math.cos(heading) * 13, by - Math.sin(heading) * 13, bx - px, by - py);
    ctx.stroke();
  }
  ctx.restore();
}

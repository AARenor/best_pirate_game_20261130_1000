// Ships: responsive helm physics and bold, individually shaped silhouettes for each sail.
import { clamp, shortestAngle } from './wind.js';

const HULLS = [
  { body: '#efe0ba', deck: '#b98649', sail: '#f7e8c4', stripe: '#c95535', flag: '#142734' }, // player
  { body: '#2c3d4b', deck: '#6f8190', sail: '#e9e5d4', stripe: '#2c3d4b', flag: '#f4c04a' }, // Iron Gull
  { body: '#a6422d', deck: '#d67c50', sail: '#f3d9b1', stripe: '#b4302a', flag: '#142734' }, // Crimson Petrel
  { body: '#c3943f', deck: '#e6bd61', sail: '#f6d878', stripe: '#3d3226', flag: '#c95535' }, // Gilded Fang
];

export function createPlayerShip() {
  return { x: 1500, y: 1040, heading: -Math.PI / 4, speed: 0, trim: .68, hull: 100, scale: 1 };
}

export function createRaiders() {
  return [
    { name: 'Iron Gull', kind: 1, x: 1870, y: 760, heading: 2.5, speed: 44, hp: 62, maxHp: 62, alive: true, cooldown: 3.4 },
    { name: 'Crimson Petrel', kind: 2, x: 1040, y: 690, heading: 1.7, speed: 50, hp: 68, maxHp: 68, alive: true, cooldown: 4.6 },
    { name: 'Gilded Fang', kind: 3, x: 2170, y: 1540, heading: -2.1, speed: 39, hp: 74, maxHp: 74, alive: true, cooldown: 5.4 },
  ];
}

export function windDrive(wind, heading, trim) {
  // Sailing with the wind fills the canvas; pointing into it still moves, but slowly.
  const alignment = (Math.cos(shortestAngle(heading, wind.dir)) + 1) / 2;
  const bestTrim = .22 + alignment * .78;
  const trimFit = clamp(1 - Math.abs(trim - bestTrim) * 1.5, .12, 1);
  return { alignment, bestTrim, trimFit, quality: clamp(.28 + alignment * .72, 0, 1) };
}

export function stepPlayerShip(player, wind, input, loadFactor, crew, dt) {
  const drive = windDrive(wind, player.heading, player.trim);
  const helmRate = 1.55 + crew.helms * .22;
  player.heading += input.turn * helmRate * dt;
  if (input.trimUp) player.trim = clamp(player.trim + dt * .8, 0, 1);
  if (input.trimDown) player.trim = clamp(player.trim - dt * .8, 0, 1);
  const targetSpeed = (36 + wind.speed * 4.6) * drive.quality * drive.trimFit * loadFactor;
  player.speed += (targetSpeed - player.speed) * Math.min(1, dt * 2.6);
  player.x += Math.cos(player.heading) * player.speed * dt;
  player.y += Math.sin(player.heading) * player.speed * dt;
  return drive;
}

export function stepRaiders(raiders, player, dt, fireVolley) {
  for (const enemy of raiders) {
    if (!enemy.alive) continue;
    const angle = Math.atan2(player.y - enemy.y, player.x - enemy.x);
    const turn = shortestAngle(angle, enemy.heading);
    enemy.heading += clamp(turn, -1, 1) * .62 * dt;
    const distance = Math.hypot(player.x - enemy.x, player.y - enemy.y);
    const chaseSpeed = distance > 190 ? enemy.speed * 1.35 : enemy.speed * .35;
    enemy.x += Math.cos(enemy.heading) * chaseSpeed * dt;
    enemy.y += Math.sin(enemy.heading) * chaseSpeed * dt;
    enemy.cooldown -= dt;
    if (enemy.cooldown <= 0 && distance < 430) {
      enemy.cooldown = 4.2 + Math.random() * 2.4;
      fireVolley(enemy, player);
    }
  }
}

function drawHull(ctx, colors, scale, heading) {
  ctx.beginPath();
  ctx.moveTo(-46, -23); ctx.lineTo(22, -24); ctx.lineTo(48, -9);
  ctx.lineTo(56, 0); ctx.lineTo(48, 9); ctx.lineTo(22, 24); ctx.lineTo(-46, 23);
  ctx.closePath();
  ctx.fillStyle = colors.body; ctx.fill();
  ctx.lineWidth = 5; ctx.strokeStyle = '#102b37'; ctx.stroke();
  ctx.fillStyle = colors.deck;
  ctx.beginPath(); ctx.ellipse(-4, 0, 38, 14, 0, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = 'rgba(16,43,55,.55)'; ctx.lineWidth = 2;
  for (let i = -2; i <= 2; i++) {
    ctx.beginPath(); ctx.moveTo(-34, i * 5); ctx.lineTo(34, i * 5); ctx.stroke();
  }
  ctx.fillStyle = '#102b37';
  for (let i = -1; i <= 1; i++) {
    ctx.fillRect(8, i * 11 - 2, 6, 4);
  }
  // Rudder and bowsprit make the heading readable at a glance.
  ctx.strokeStyle = '#102b37'; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.moveTo(-46, 0); ctx.lineTo(-59, 0); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(52, 0); ctx.lineTo(75, 0); ctx.stroke();
  ctx.scale(scale, scale);
  return heading;
}

function drawCanvas(ctx, colors, kind, time) {
  const billow = Math.sin(time * 2.1) * 3;
  ctx.strokeStyle = '#102b37'; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.moveTo(0, -26); ctx.lineTo(0, 22); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(-15, -24); ctx.lineTo(-15, 20); ctx.stroke();
  if (kind === 1) {
    ctx.fillStyle = colors.sail;
    ctx.beginPath(); ctx.moveTo(-16, -18); ctx.quadraticCurveTo(12, -30 - billow, 34, -5); ctx.lineTo(-16, -2); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = colors.stripe;
    ctx.beginPath(); ctx.moveTo(-14, 2); ctx.quadraticCurveTo(16, -8, 32, 5); ctx.lineTo(-14, 15); ctx.closePath(); ctx.fill(); ctx.stroke();
  } else if (kind === 2) {
    ctx.fillStyle = colors.sail;
    ctx.beginPath(); ctx.moveTo(-18, -20); ctx.quadraticCurveTo(16, -36 - billow, 38, -8); ctx.lineTo(-18, -3); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = colors.stripe;
    for (let i = 0; i < 3; i++) {
      ctx.fillRect(-10 + i * 15, -14 - i * 3, 7, 17 + i * 3);
    }
    ctx.fillStyle = colors.sail;
    ctx.beginPath(); ctx.moveTo(-20, 3); ctx.quadraticCurveTo(8, -8, 30, 8); ctx.lineTo(-20, 17); ctx.closePath(); ctx.fill(); ctx.stroke();
  } else if (kind === 3) {
    ctx.fillStyle = colors.sail;
    ctx.beginPath(); ctx.moveTo(-20, -24); ctx.quadraticCurveTo(14, -42 - billow, 40, -10); ctx.lineTo(-20, -3); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = colors.stripe;
    ctx.beginPath(); ctx.moveTo(-12, -20); ctx.lineTo(2, -26); ctx.lineTo(-4, -7); ctx.closePath(); ctx.fill();
  } else {
    ctx.fillStyle = colors.sail;
    ctx.beginPath(); ctx.moveTo(-17, -19); ctx.quadraticCurveTo(10, -35 - billow, 33, -7); ctx.lineTo(-17, -2); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = colors.stripe;
    ctx.beginPath(); ctx.moveTo(-15, 3); ctx.quadraticCurveTo(12, -6, 30, 6); ctx.lineTo(-15, 16); ctx.closePath(); ctx.fill(); ctx.stroke();
  }
  ctx.fillStyle = colors.flag;
  ctx.beginPath(); ctx.moveTo(0, -28); ctx.lineTo(29, -23); ctx.lineTo(23, -13); ctx.lineTo(0, -16); ctx.closePath(); ctx.fill();
  ctx.stroke();
  if (kind === 0) { // original ship's mark: a gold compass star
    ctx.fillStyle = '#f4c04a';
    ctx.beginPath(); ctx.moveTo(13, -23); ctx.lineTo(17, -19); ctx.lineTo(13, -15); ctx.lineTo(9, -19); ctx.closePath(); ctx.fill();
  }
}

export function drawShip(ctx, x, y, heading, kind, scale = 1, time = 0, ghost = false) {
  const colors = HULLS[kind] || HULLS[0];
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(heading);
  if (ghost) ctx.globalAlpha = .55;
  drawHull(ctx, colors, scale, heading);
  drawCanvas(ctx, colors, kind, time);
  ctx.restore();
}

export function drawWake(ctx, x, y, heading, speed, time) {
  if (speed < 8) return;
  ctx.save();
  ctx.translate(x, y); ctx.rotate(heading);
  ctx.strokeStyle = 'rgba(239,253,240,.55)'; ctx.lineWidth = 3;
  for (let i = 0; i < 3; i++) {
    const d = 62 + i * 19 + (time * 32 % 14);
    ctx.beginPath();
    ctx.moveTo(-d, -22 - i * 5);
    ctx.quadraticCurveTo(-d + 18, -12, -d - 8, -2);
    ctx.moveTo(-d, 22 + i * 5);
    ctx.quadraticCurveTo(-d + 18, 12, -d - 8, 2);
    ctx.stroke();
  }
  ctx.restore();
}

export function drawShipLabel(ctx, x, y, text, color = '#f4e3bd', size = 15) {
  ctx.font = `bold ${size}px "Trebuchet MS", sans-serif`;
  const w = ctx.measureText(text).width + 16;
  ctx.fillStyle = 'rgba(10,29,41,.86)';
  ctx.fillRect(x - w / 2, y - 14, w, 22);
  ctx.fillStyle = color;
  ctx.textAlign = 'center'; ctx.fillText(text, x, y + 2); ctx.textAlign = 'left';
}

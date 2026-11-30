// Two silhouettes: Marrow's square sails, Vellum's lateen, Quill's lug.

import { projectSea, SEA_VIEW } from './render-sea.js';

export function drawWake(ctx, ship) {
  for (const mark of ship.wake) {
    const p = projectSea(mark.x, mark.y, ship);
    if (p.y < SEA_VIEW.horizon) continue;
    ctx.fillStyle = `rgba(244, 239, 228, ${0.2 + mark.life * 0.5})`;
    ctx.beginPath();
    ctx.ellipse(p.x, p.y, 8 * p.scale + 4, 4 * p.scale + 2, ship.heading, 0, Math.PI * 2);
    ctx.fill();
  }
}

export function drawShipUnderSail(ctx, ship, windFrom, bob) {
  const p = projectSea(ship.x, ship.y, ship);
  ctx.save();
  ctx.translate(p.x, p.y + bob);
  ctx.rotate(ship.heading);
  ctx.scale(1.18, 1.18);

  ctx.beginPath();
  ctx.moveTo(0, -28);
  ctx.lineTo(15, -8);
  ctx.lineTo(16, 26);
  ctx.lineTo(0, 34);
  ctx.lineTo(-16, 26);
  ctx.lineTo(-15, -8);
  ctx.closePath();
  ctx.fillStyle = '#2a160f';
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = '#120a06';
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(-10, -16);
  ctx.lineTo(-11, 22);
  ctx.strokeStyle = '#e0a060';
  ctx.lineWidth = 3;
  ctx.stroke();

  ctx.strokeStyle = '#1a100c';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(0, -4);
  ctx.lineTo(0, -78);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(-30, -68);
  ctx.lineTo(30, -68);
  ctx.moveTo(-24, -46);
  ctx.lineTo(24, -46);
  ctx.stroke();

  drawSquareSail(ctx, -70, 58, 22);
  drawSquareSail(ctx, -46, 46, 16);

  ctx.fillStyle = '#d4894a';
  ctx.beginPath();
  ctx.moveTo(0, -78);
  ctx.lineTo(18, -70);
  ctx.lineTo(0, -64);
  ctx.fill();
  ctx.restore();
  return p;
}

export function drawEnemySail(ctx, enemy, player, close) {
  const p = projectSea(enemy.x, enemy.y, player);
  const scale = Math.max(0.8, p.scale * 1.55);
  drawLateen(ctx, p.x, p.y, scale, enemy.heading);
  if (close) paintShipLabel(ctx, 'VELLUM', p.x + 62, p.y - 36);
  return p;
}

export function drawHorizonSail(ctx, kind, x, y) {
  if (kind === 'lug') drawLug(ctx, x, y, 1, 0);
  else drawLateen(ctx, x, y, 1.15, 0);
}

function drawSquareSail(ctx, top, w, h) {
  ctx.beginPath();
  ctx.rect(-w / 2, top, w, h);
  ctx.fillStyle = '#f7f1e4';
  ctx.fill();
  ctx.strokeStyle = '#2a2118';
  ctx.lineWidth = 1.8;
  ctx.stroke();
}

function drawLateen(ctx, x, y, scale, heading) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(heading);
  ctx.scale(scale, scale);
  ctx.fillStyle = '#141414';
  ctx.strokeStyle = '#000';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, -22);
  ctx.lineTo(13, 16);
  ctx.lineTo(-13, 16);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(-1, 12);
  ctx.lineTo(7, -54);
  ctx.stroke();
  ctx.fillStyle = '#e23b4a';
  ctx.beginPath();
  ctx.moveTo(7, -54);
  ctx.lineTo(-28, -2);
  ctx.lineTo(11, 8);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#4a1016';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.restore();
}

function drawLug(ctx, x, y, scale, heading) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(heading);
  ctx.scale(scale, scale);
  ctx.fillStyle = '#1c2430';
  ctx.beginPath();
  ctx.moveTo(0, -14);
  ctx.lineTo(13, 12);
  ctx.lineTo(-13, 12);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#2a4068';
  ctx.beginPath();
  ctx.moveTo(-18, -32);
  ctx.lineTo(20, -38);
  ctx.lineTo(16, -8);
  ctx.lineTo(-20, -2);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#0c1018';
  ctx.lineWidth = 1.6;
  ctx.stroke();
  ctx.restore();
}

function paintShipLabel(ctx, text, x, y) {
  ctx.font = 'bold 16px Georgia, Palatino, serif';
  ctx.textAlign = 'center';
  ctx.lineWidth = 4;
  ctx.strokeStyle = '#1a120c';
  ctx.strokeText(text, x, y);
  ctx.fillStyle = '#ffd0c8';
  ctx.fillText(text, x, y);
}

// Two silhouettes on the chart: Marrow's square canvas, Vellum's lateen, Quill's lug.
// The horizon sail is a side profile so it reads against the sky when the sheet shrinks.

import { projectSea } from './render-sea.js';

export function drawWake(ctx, ship) {
  for (const mark of ship.wake) {
    const p = projectSea(mark.x, mark.y, ship);
    const life = mark.life < 0 ? 0 : mark.life;
    const spread = (1 - life) * 22 + 8;
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.rotate(ship.heading);
    ctx.strokeStyle = `rgba(255, 244, 220, ${0.2 + life * 0.6})`;
    ctx.lineWidth = 2.2 + life * 2;
    ctx.beginPath();
    ctx.moveTo(-spread, 6);
    ctx.quadraticCurveTo(0, -4, spread, 6);
    ctx.stroke();
    ctx.fillStyle = `rgba(255, 248, 230, ${life * 0.45})`;
    ctx.beginPath();
    ctx.ellipse(0, 3, spread * 0.85, 3.2, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}

export function drawShipUnderSail(ctx, ship, windFrom, bob) {
  const p = projectSea(ship.x, ship.y, ship);
  const billow = Math.sin(windFrom - ship.heading) * 9;
  const heel = billow * 0.011;
  ctx.save();
  ctx.translate(p.x, p.y + bob);
  ctx.rotate(ship.heading + heel);
  ctx.scale(2.2, 2.2);
  drawSquareRig(ctx, billow);
  ctx.restore();
  paintName(ctx, 'MARROW', p.x, p.y + 86, '#fff1d4');
  return p;
}

export function drawEnemySail(ctx, enemy, player, close) {
  const p = projectSea(enemy.x, enemy.y, player);
  const scale = Math.max(1.05, p.scale * 2.15);
  drawLateenOnChart(ctx, p.x, p.y, scale, enemy.heading);
  if (close) paintName(ctx, 'VELLUM', p.x + 62, p.y - 36, '#ffd0c4');
  return p;
}

export function drawPicketSail(ctx, picket, player) {
  const p = projectSea(picket.x, picket.y, player);
  if (p.y < 200 || p.y > 740 || p.x < 280 || p.x > 1000) return p;
  const scale = Math.max(0.7, p.scale * 1.55);
  drawLugOnChart(ctx, p.x, p.y, scale, 0.4);
  paintName(ctx, 'QUILL', p.x, p.y - 28 * scale - 8, '#d6e4ff');
  return p;
}

export function drawHorizonSail(ctx, kind, x, y) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(1.18, 1.18);
  if (kind === 'lug') drawHorizonLug(ctx);
  else drawHorizonLateen(ctx);
  ctx.restore();
}

function drawSquareRig(ctx, billow) {
  ctx.fillStyle = 'rgba(8, 16, 24, 0.38)';
  ctx.beginPath();
  ctx.ellipse(3, 10, 20, 40, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.beginPath();
  ctx.moveTo(0, -48);
  ctx.bezierCurveTo(18, -34, 20, 8, 15, 38);
  ctx.quadraticCurveTo(8, 50, 0, 46);
  ctx.quadraticCurveTo(-8, 50, -15, 38);
  ctx.bezierCurveTo(-20, 8, -18, -34, 0, -48);
  ctx.closePath();
  const hull = ctx.createLinearGradient(-18, 0, 18, 0);
  hull.addColorStop(0, '#1a0c08');
  hull.addColorStop(0.45, '#5a2c18');
  hull.addColorStop(1, '#2a140c');
  ctx.fillStyle = hull;
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = '#100804';
  ctx.stroke();

  ctx.fillStyle = '#c4894a';
  ctx.beginPath();
  ctx.moveTo(0, -34);
  ctx.lineTo(7, 28);
  ctx.lineTo(-7, 28);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(60, 28, 12, 0.55)';
  ctx.lineWidth = 1;
  for (let i = 0; i < 5; i++) {
    const gy = -22 + i * 10;
    ctx.beginPath();
    ctx.moveTo(-6, gy);
    ctx.lineTo(6, gy);
    ctx.stroke();
  }

  ctx.fillStyle = '#120a06';
  for (let i = 0; i < 4; i++) {
    const gy = -16 + i * 11;
    ctx.fillRect(-17, gy, 5, 3.2);
    ctx.fillRect(12, gy, 5, 3.2);
    ctx.fillStyle = '#e7c27a';
    ctx.fillRect(-16.2, gy + 0.6, 2.2, 1.6);
    ctx.fillRect(13, gy + 0.6, 2.2, 1.6);
    ctx.fillStyle = '#120a06';
  }

  ctx.strokeStyle = '#3a2414';
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.moveTo(0, -42);
  ctx.lineTo(0, -64);
  ctx.stroke();

  ctx.strokeStyle = '#24160e';
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.moveTo(0, -6);
  ctx.lineTo(0, -102);
  ctx.moveTo(0, 18);
  ctx.lineTo(0, -58);
  ctx.stroke();

  drawCloth(ctx, -92, 58, 24, billow, '#f4efe4', '#d9c7a4');
  drawCloth(ctx, -62, 48, 20, billow * 0.7, '#f7f3ea', '#e4d3b4');
  drawCloth(ctx, -36, 30, 15, billow * 0.4, '#fff8ee', '#eadcc4');

  ctx.strokeStyle = 'rgba(28, 18, 10, 0.7)';
  ctx.lineWidth = 0.8;
  ctx.beginPath();
  ctx.moveTo(-28, -86);
  ctx.lineTo(0, -6);
  ctx.lineTo(28, -86);
  ctx.moveTo(-22, -56);
  ctx.lineTo(0, 16);
  ctx.lineTo(22, -56);
  ctx.stroke();

  ctx.fillStyle = '#e23a32';
  ctx.beginPath();
  ctx.moveTo(0, -102);
  ctx.lineTo(16, -94);
  ctx.lineTo(0, -88);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = '#f0c56a';
  ctx.beginPath();
  ctx.arc(0, 40, 3.2, 0, Math.PI * 2);
  ctx.fill();
}

function drawCloth(ctx, top, w, h, shear, light, shade) {
  ctx.beginPath();
  ctx.moveTo(-w / 2 + shear, top);
  ctx.quadraticCurveTo(shear * 0.2, top + h * 0.45, -w / 2 + shear * 0.3, top + h);
  ctx.lineTo(w / 2 - shear * 0.15, top + h);
  ctx.quadraticCurveTo(shear * 0.5, top + h * 0.4, w / 2 + shear * 0.35, top);
  ctx.closePath();
  const cloth = ctx.createLinearGradient(-w / 2, top, w / 2, top + h);
  cloth.addColorStop(0, shade);
  cloth.addColorStop(0.4, light);
  cloth.addColorStop(1, shade);
  ctx.fillStyle = cloth;
  ctx.fill();
  ctx.strokeStyle = '#3a2a1c';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.strokeStyle = 'rgba(90, 60, 36, 0.45)';
  ctx.lineWidth = 0.8;
  ctx.beginPath();
  ctx.moveTo(shear * 0.2, top + 2);
  ctx.lineTo(shear * 0.05, top + h - 2);
  ctx.stroke();
  ctx.strokeStyle = '#24160e';
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.moveTo(-w / 2 - 2, top + 1);
  ctx.lineTo(w / 2 + 2, top + 1);
  ctx.stroke();
}

function drawLateenOnChart(ctx, x, y, scale, heading) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(heading);
  ctx.scale(scale, scale);

  ctx.fillStyle = 'rgba(8, 12, 18, 0.35)';
  ctx.beginPath();
  ctx.ellipse(2, 6, 14, 26, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.beginPath();
  ctx.moveTo(0, -32);
  ctx.lineTo(12, 8);
  ctx.lineTo(8, 28);
  ctx.lineTo(-8, 28);
  ctx.lineTo(-12, 8);
  ctx.closePath();
  ctx.fillStyle = '#1c2430';
  ctx.fill();
  ctx.strokeStyle = '#0a0c10';
  ctx.lineWidth = 1.8;
  ctx.stroke();

  ctx.strokeStyle = '#14181e';
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.moveTo(2, 6);
  ctx.lineTo(-6, -62);
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(-6, -60);
  ctx.lineTo(-36, -6);
  ctx.lineTo(10, 4);
  ctx.closePath();
  const sail = ctx.createLinearGradient(-36, -60, 10, 4);
  sail.addColorStop(0, '#ff7a62');
  sail.addColorStop(0.55, '#e23b42');
  sail.addColorStop(1, '#8e1c28');
  ctx.fillStyle = sail;
  ctx.fill();
  ctx.strokeStyle = '#4a1016';
  ctx.lineWidth = 1.6;
  ctx.stroke();

  ctx.fillStyle = '#f2d48a';
  ctx.beginPath();
  ctx.moveTo(-6, -62);
  ctx.lineTo(8, -56);
  ctx.lineTo(-6, -52);
  ctx.fill();
  ctx.restore();
}
function drawLugOnChart(ctx, x, y, scale, heading) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(heading);
  ctx.scale(scale, scale);
  ctx.fillStyle = 'rgba(8, 12, 18, 0.32)';
  ctx.beginPath();
  ctx.ellipse(1, 5, 12, 20, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(0, -26);
  ctx.lineTo(10, 6);
  ctx.lineTo(6, 22);
  ctx.lineTo(-6, 22);
  ctx.lineTo(-10, 6);
  ctx.closePath();
  ctx.fillStyle = '#243044';
  ctx.fill();
  ctx.strokeStyle = '#101820';
  ctx.lineWidth = 1.6;
  ctx.stroke();
  ctx.strokeStyle = '#1a2430';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, 2);
  ctx.lineTo(0, -48);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(-22, -40);
  ctx.lineTo(18, -44);
  ctx.lineTo(16, -12);
  ctx.lineTo(-20, -8);
  ctx.closePath();
  const cloth = ctx.createLinearGradient(-22, -44, 18, -8);
  cloth.addColorStop(0, '#1e3358');
  cloth.addColorStop(0.5, '#4a6ea8');
  cloth.addColorStop(1, '#1a2a48');
  ctx.fillStyle = cloth;
  ctx.fill();
  ctx.strokeStyle = '#101820';
  ctx.lineWidth = 1.3;
  ctx.stroke();
  ctx.fillStyle = '#f0d48a';
  ctx.beginPath();
  ctx.moveTo(0, -48);
  ctx.lineTo(10, -42);
  ctx.lineTo(0, -40);
  ctx.fill();
  ctx.restore();
}

function drawHorizonLateen(ctx) {
  ctx.fillStyle = 'rgba(40, 18, 12, 0.35)';
  ctx.beginPath();
  ctx.ellipse(4, 6, 30, 4, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#1a100c';
  ctx.beginPath();
  ctx.moveTo(-34, 3);
  ctx.quadraticCurveTo(-30, -9, -4, -11);
  ctx.quadraticCurveTo(22, -10, 36, 1);
  ctx.quadraticCurveTo(10, 6, -34, 3);
  ctx.fill();
  ctx.strokeStyle = '#0c0806';
  ctx.lineWidth = 1.4;
  ctx.stroke();

  ctx.strokeStyle = '#1a100c';
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.moveTo(4, -8);
  ctx.lineTo(4, -78);
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(6, -76);
  ctx.lineTo(-40, -16);
  ctx.lineTo(12, -10);
  ctx.closePath();
  const sail = ctx.createLinearGradient(-40, -76, 12, -8);
  sail.addColorStop(0, '#ff8a72');
  sail.addColorStop(0.5, '#e23b42');
  sail.addColorStop(1, '#9a2030');
  ctx.fillStyle = sail;
  ctx.fill();
  ctx.strokeStyle = '#4a1018';
  ctx.lineWidth = 1.6;
  ctx.stroke();

  ctx.strokeStyle = 'rgba(40, 16, 12, 0.65)';
  ctx.lineWidth = 0.9;
  ctx.beginPath();
  ctx.moveTo(6, -76);
  ctx.lineTo(-8, -14);
  ctx.moveTo(-40, -16);
  ctx.lineTo(4, -8);
  ctx.stroke();

  ctx.fillStyle = '#f3d48a';
  ctx.beginPath();
  ctx.moveTo(4, -78);
  ctx.lineTo(20, -70);
  ctx.lineTo(4, -66);
  ctx.closePath();
  ctx.fill();
}

function drawHorizonLug(ctx) {
  ctx.fillStyle = '#121820';
  ctx.beginPath();
  ctx.moveTo(-26, 3);
  ctx.quadraticCurveTo(0, -8, 28, 2);
  ctx.lineTo(-26, 3);
  ctx.fill();
  ctx.strokeStyle = '#0c1016';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, -4);
  ctx.lineTo(0, -58);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(-22, -48);
  ctx.lineTo(24, -52);
  ctx.lineTo(20, -16);
  ctx.lineTo(-24, -12);
  ctx.closePath();
  ctx.fillStyle = '#2c4a78';
  ctx.fill();
  ctx.strokeStyle = '#101820';
  ctx.lineWidth = 1.4;
  ctx.stroke();
  ctx.fillStyle = '#e7c98a';
  ctx.beginPath();
  ctx.moveTo(0, -58);
  ctx.lineTo(12, -52);
  ctx.lineTo(0, -48);
  ctx.fill();
}

function paintName(ctx, text, x, y, fill) {
  ctx.save();
  ctx.font = 'bold 15px Georgia, Palatino, serif';
  ctx.textAlign = 'center';
  ctx.lineWidth = 4;
  ctx.strokeStyle = '#140e0a';
  ctx.strokeText(text, x, y);
  ctx.fillStyle = fill;
  ctx.fillText(text, x, y);
  ctx.restore();
}

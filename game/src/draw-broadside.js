// Thick cannon arc on the water, from the beam toward the aim, with a landing splash.

import { projectToChart } from './chart-sea.js';
import { waterLabel } from './draw-chart.js';

export function drawCannonArc(ctx, cam, points, shotT, splashes) {
  const aim = points.length ? points[points.length - 1] : null;
  const projectedAim = aim ? projectToChart(aim.x, aim.y, cam) : null;
  const end = projectedAim
    ? { sx: Math.max(340, Math.min(980, projectedAim.sx)), sy: Math.max(300, Math.min(460, projectedAim.sy)) }
    : { sx: 820, sy: 340 };
  const start = { sx: 700, sy: 490 };
  const bow = (end.sx - start.sx) * 0.15;
  const control = {
    sx: (start.sx + end.sx) / 2 + 90 + bow,
    sy: (start.sy + end.sy) / 2 + 36,
  };
  const screen = [];
  for (let i = 0; i <= 24; i += 1) {
    const t = i / 24;
    const u = 1 - t;
    screen.push({
      sx: u * u * start.sx + 2 * u * t * control.sx + t * t * end.sx,
      sy: u * u * start.sy + 2 * u * t * control.sy + t * t * end.sy,
      t,
    });
  }
  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.strokeStyle = 'rgba(12, 8, 6, 0.55)';
  ctx.lineWidth = 18;
  strokeChain(ctx, screen);
  ctx.strokeStyle = '#f0c14a';
  ctx.lineWidth = 11;
  strokeChain(ctx, screen);
  ctx.strokeStyle = '#fff6d4';
  ctx.lineWidth = 3;
  strokeChain(ctx, screen);
  for (const p of screen) {
    if (Math.round(p.t * 24) % 3 !== 0) continue;
    ctx.fillStyle = '#e24b38';
    ctx.beginPath();
    ctx.arc(p.sx, p.sy, 5, 0, Math.PI * 2);
    ctx.fill();
  }
  waterLabel(ctx, 'CANNON ARC', screen[20].sx + 54, screen[20].sy + 22);
  if (shotT != null) {
    const ball = screen.reduce((best, p) => (Math.abs(p.t - shotT) < Math.abs(best.t - shotT) ? p : best), screen[0]);
    ctx.fillStyle = '#140e0c';
    ctx.beginPath();
    ctx.arc(ball.sx, ball.sy - 8, 7, 0, Math.PI * 2);
    ctx.fill();
  }
  if (splashes.some((splash) => splash.age >= 0)) {
    const land = screen[screen.length - 1];
    ctx.strokeStyle = 'rgba(244, 236, 220, 0.95)';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.ellipse(land.sx, land.sy, 36, 14, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(land.sx, land.sy, 18, 7, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = 'rgba(236, 242, 246, 0.9)';
    ctx.fillRect(land.sx - 4, land.sy - 46, 8, 36);
    waterLabel(ctx, 'SPLASH', land.sx + 58, land.sy + 4);
  }
  ctx.restore();
}

function strokeChain(ctx, screen) {
  ctx.beginPath();
  ctx.moveTo(screen[0].sx, screen[0].sy);
  ctx.strokeStyle = ctx.strokeStyle;
  for (let i = 1; i < screen.length; i += 1) ctx.lineTo(screen[i].sx, screen[i].sy);
  ctx.stroke();
}

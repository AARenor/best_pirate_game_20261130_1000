// Draws the charted sea: night sky, wet water, grid, soundings, bearings, islands.

import { HORIZON, places, projectToChart, chartedSeaMarks, depthSounding } from './chart-sea.js';

const STARS = [
  [80, 28], [140, 70], [210, 36], [300, 88], [380, 24], [460, 64], [540, 40],
  [620, 18], [700, 72], [790, 30], [860, 84], [940, 22], [1020, 58], [1100, 34],
  [160, 110], [480, 100], [760, 108], [1180, 90], [90, 140], [1000, 120],
];

export function drawChartedSea(ctx, cam, time, kick) {
  ctx.save();
  ctx.translate(0, Math.max(0, kick) * 0.6);
  drawSky(ctx);
  drawWater(ctx, time);
  drawMoonPath(ctx, time);
  drawSwellBands(ctx, time);
  drawGrid(ctx, cam);
  drawSoundings(ctx, cam);
  drawIslands(ctx, cam);
  drawBearings(ctx, cam);
  ctx.restore();
}

function drawSky(ctx) {
  const sky = ctx.createLinearGradient(0, 0, 0, 268);
  sky.addColorStop(0, '#070b14');
  sky.addColorStop(0.45, '#12182c');
  sky.addColorStop(0.78, '#2a1c28');
  sky.addColorStop(1, '#c4845a');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, 1280, 268);
  ctx.fillStyle = '#f4ecd4';
  ctx.beginPath();
  ctx.arc(520, 74, 16, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(244, 236, 212, 0.18)';
  ctx.beginPath();
  ctx.arc(520, 74, 28, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#f7f1e2';
  for (const [x, y] of STARS) {
    ctx.fillRect(x, y, 2, 2);
  }
  ctx.fillStyle = '#1a140e';
  ctx.fillRect(0, 252, 1280, 6);
  ctx.fillStyle = 'rgba(244, 214, 170, 0.85)';
  ctx.fillRect(0, 248, 1280, 2);
}

function drawWater(ctx, time) {
  const sea = ctx.createLinearGradient(0, 248, 0, 800);
  sea.addColorStop(0, '#3a5c68');
  sea.addColorStop(0.18, '#163848');
  sea.addColorStop(0.55, '#0c2434');
  sea.addColorStop(1, '#061018');
  ctx.fillStyle = sea;
  ctx.fillRect(0, 250, 1280, 550);
  ctx.globalAlpha = 0.18;
  ctx.fillStyle = '#1d4e5c';
  for (let y = 270; y < 780; y += 28) {
    const wobble = Math.sin(time * 0.8 + y * 0.05) * 6;
    ctx.fillRect(0, y + wobble, 1280, 2);
  }
  ctx.globalAlpha = 1;
}

function drawMoonPath(ctx, time) {
  for (let i = 0; i < 16; i += 1) {
    const t = i / 16;
    const y = 268 + t * 470;
    const w = 10 + t * 78;
    const x = 560 + Math.sin(time * 0.35 + i * 0.4) * 5;
    ctx.fillStyle = `rgba(236, 196, 120, ${0.045 + (1 - t) * 0.07})`;
    ctx.beginPath();
    ctx.ellipse(x, y, w, 3.2 + t * 2, 0, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawSwellBands(ctx, time) {
  ctx.strokeStyle = 'rgba(186, 214, 206, 0.16)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 5; i += 1) {
    const y = 340 + i * 70 + Math.sin(time * 0.9 + i) * 6;
    ctx.beginPath();
    ctx.moveTo(260, y);
    ctx.bezierCurveTo(480, y - 10, 760, y + 12, 1040, y - 4);
    ctx.stroke();
  }
}

function drawGrid(ctx, cam) {
  ctx.strokeStyle = 'rgba(212, 176, 106, 0.42)';
  ctx.lineWidth = 1.4;
  const step = 100;
  const minX = cam.x - 800;
  const maxX = cam.x + 800;
  const minY = cam.y - 240;
  const maxY = cam.y + 980;
  for (let x = Math.floor(minX / step) * step; x <= maxX; x += step) {
    strokeWorld(ctx, cam, x, minY, x, maxY);
  }
  for (let y = Math.floor(minY / step) * step; y <= maxY; y += step) {
    strokeWorld(ctx, cam, minX, y, maxX, y);
  }
}

function strokeWorld(ctx, cam, x1, y1, x2, y2) {
  const pts = [];
  for (let i = 0; i <= 10; i += 1) {
    const t = i / 10;
    const p = projectToChart(x1 + (x2 - x1) * t, y1 + (y2 - y1) * t, cam);
    if (!p || p.sy < 250 || p.sy > 800) continue;
    pts.push(p);
  }
  if (pts.length < 2) return;
  ctx.beginPath();
  ctx.moveTo(pts[0].sx, pts[0].sy);
  for (let i = 1; i < pts.length; i += 1) ctx.lineTo(pts[i].sx, pts[i].sy);
  ctx.stroke();
}

function drawSoundings(ctx, cam) {
  ctx.fillStyle = 'rgba(243, 230, 200, 0.78)';
  ctx.font = '700 13px "Roboto Condensed", "Liberation Sans", sans-serif';
  ctx.textAlign = 'center';
  for (const mark of chartedSeaMarks(cam)) {
    if (mark.fathoms > 6) continue;
    if (Math.hypot(mark.sx - 640, mark.sy - 568) < 120) continue;
    ctx.fillText(String(mark.fathoms), mark.sx, mark.sy);
  }
  ctx.fillStyle = 'rgba(240, 193, 74, 0.95)';
  ctx.font = '800 18px "Roboto Condensed", "Liberation Sans", sans-serif';
  ctx.fillText('CHARTED SEA', 430, 400);
}

function drawIslands(ctx, cam) {
  for (const place of places) {
    const c = projectToChart(place.x, place.y, cam);
    const edge = projectToChart(place.x + place.r, place.y, cam);
    if (!c || c.sy < 250 || c.sy > 780) continue;
    const rx = edge ? Math.max(14, Math.min(70, Math.abs(edge.sx - c.sx))) : 22;
    const ry = Math.max(8, rx * 0.42);
    ctx.fillStyle = '#1a140e';
    ctx.beginPath();
    ctx.ellipse(c.sx, c.sy, rx, ry, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#6a5030';
    ctx.beginPath();
    ctx.ellipse(c.sx, c.sy - ry * 0.15, rx * 0.72, ry * 0.45, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = place.lantern;
    ctx.beginPath();
    ctx.arc(c.sx + rx * 0.2, c.sy, 3.5, 0, Math.PI * 2);
    ctx.fill();
    if (c.sx > 300 && c.sx < 980) label(ctx, place.name, c.sx, c.sy - ry - 10, '#f3e6c8');
  }
}

export function drawBearings(ctx, cam) {
  ctx.font = '700 13px "Roboto Condensed", "Liberation Sans", sans-serif';
  ctx.textAlign = 'center';
  for (const place of places) {
    const rel = Math.atan2(place.x - cam.x, place.y - cam.y) - cam.heading;
    const ang = Math.atan2(Math.sin(rel), Math.cos(rel));
    if (Math.abs(ang) > 1.15) continue;
    const sx = 640 + ang * 340;
    if (sx < 360 || sx > 940) continue;
    if (sx > 520 && sx < 920) continue;
    label(ctx, place.name, sx, 232, '#f3e6c8');
  }
}

function label(ctx, text, x, y, color) {
  ctx.font = '700 14px "Roboto Condensed", "Liberation Sans", sans-serif';
  const w = ctx.measureText(text).width;
  ctx.fillStyle = 'rgba(7, 12, 18, 0.72)';
  ctx.fillRect(x - w / 2 - 5, y - 13, w + 10, 18);
  ctx.fillStyle = color;
  ctx.textAlign = 'center';
  ctx.fillText(text, x, y);
}

export function waterLabel(ctx, text, x, y) {
  label(ctx, text, x, y, '#f0c14a');
}

export { depthSounding };

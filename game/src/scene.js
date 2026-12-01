// Paints the charted sea, the ship under sail, the horizon sail, and the cannon arc on the water.

import { VIEW_H, VIEW_W, bearingTo, compassName, formatNm, projectWorld, yardsBetween } from './geom.js';
import { soundings } from './chart.js';
import { arcPoints } from './cannon.js';
import { drawEnemySailOnHorizon, drawShipUnderSail, plate } from './ships.js';

export function drawChartedSea(ctx, world) {
  const camX = world.x;
  const camY = world.y;
  paintSky(ctx, world.time);
  paintSea(ctx, world.time);
  paintChartGrid(ctx, camX, camY);
  paintSoundings(ctx, camX, camY);
  paintIslands(ctx, world);
  paintRhumb(ctx, world);
  paintCompassRose(ctx, camX, camY);
  paintWake(ctx, world);
  paintCannonArcOnWater(ctx, world);
  paintSplashes(ctx, world);
  paintEnemies(ctx, world);
  paintPlayer(ctx, world);
  paintHorizonCall(ctx, world);
}

function paintSky(ctx, time) {
  const sky = ctx.createLinearGradient(0, 0, 0, 268);
  sky.addColorStop(0, '#1a2340');
  sky.addColorStop(0.45, '#3e516c');
  sky.addColorStop(0.82, '#c9b79a');
  sky.addColorStop(1, '#ead7b4');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, VIEW_W, 272);
  ctx.fillStyle = 'rgba(244, 232, 206, 0.9)';
  ctx.beginPath();
  ctx.arc(210 + Math.sin(time * 0.05) * 4, 168, 18, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(244, 232, 206, 0.18)';
  ctx.beginPath();
  ctx.arc(210, 168, 40, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(232, 220, 200, 0.28)';
  cloud(ctx, 520, 70, 90);
  cloud(ctx, 860, 96, 70);
  ctx.fillStyle = 'rgba(234, 215, 180, 0.55)';
  ctx.fillRect(0, 248, VIEW_W, 3);
}

function cloud(ctx, x, y, w) {
  ctx.beginPath();
  ctx.ellipse(x, y, w, 12, 0, 0, Math.PI * 2);
  ctx.ellipse(x + w * 0.35, y + 4, w * 0.55, 10, 0, 0, Math.PI * 2);
  ctx.fill();
}

function paintSea(ctx, time) {
  const sea = ctx.createLinearGradient(0, 240, 0, VIEW_H);
  sea.addColorStop(0, '#8aa399');
  sea.addColorStop(0.16, '#2c5c58');
  sea.addColorStop(0.46, '#163e42');
  sea.addColorStop(1, '#0c2428');
  ctx.fillStyle = sea;
  ctx.fillRect(0, 246, VIEW_W, VIEW_H - 246);
  ctx.strokeStyle = 'rgba(214, 226, 170, 0.16)';
  ctx.lineWidth = 1.5;
  for (let band = 0; band < 9; band += 1) {
    const y0 = 280 + band * 42;
    ctx.beginPath();
    for (let x = 0; x <= VIEW_W; x += 16) {
      const y = y0 + Math.sin(x * 0.02 + time * 0.8 + band) * (3 + band * 0.3);
      if (x === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();
  }
}

function paintChartGrid(ctx, camX, camY) {
  ctx.save();
  ctx.strokeStyle = 'rgba(215, 226, 122, 0.38)';
  ctx.lineWidth = 1.2;
  const step = 400;
  const minX = camX - 1400;
  const maxX = camX + 1600;
  const minY = camY - 500;
  const maxY = camY + 1400;
  for (let x = Math.floor(minX / step) * step; x <= maxX; x += step) {
    strokeWorldLine(ctx, x, minY, x, maxY, camX, camY);
  }
  for (let y = Math.floor(minY / step) * step; y <= maxY; y += step) {
    strokeWorldLine(ctx, minX, y, maxX, y, camX, camY);
  }
  ctx.restore();
}

function strokeWorldLine(ctx, x0, y0, x1, y1, camX, camY) {
  const a = projectWorld(x0, y0, camX, camY);
  const b = projectWorld(x1, y1, camX, camY);
  if (a.sy < 230 && b.sy < 230) return;
  ctx.beginPath();
  ctx.moveTo(a.sx, Math.max(250, a.sy));
  ctx.lineTo(b.sx, Math.max(250, b.sy));
  ctx.stroke();
}

function paintSoundings(ctx, camX, camY) {
  ctx.fillStyle = 'rgba(215, 226, 122, 0.85)';
  ctx.font = 'italic 15px Georgia, serif';
  ctx.textAlign = 'center';
  for (const mark of soundings()) {
    const p = projectWorld(mark.x, mark.y, camX, camY);
    if (p.sy < 260 || p.sy > 600 || p.sx < 20 || p.sx > 1240) continue;
    ctx.fillText(String(mark.fathom), p.sx, p.sy);
  }
  ctx.font = '700 14px Georgia, serif';
  ctx.fillStyle = 'rgba(244, 234, 214, 0.72)';
  const title = projectWorld(camX - 80, camY + 180, camX, camY);
  ctx.fillText('SABLE REACH · fathoms', title.sx, Math.min(title.sy, 300));
}

function paintIslands(ctx, world) {
  for (const place of world.places) {
    const p = projectWorld(place.x, place.y, world.x, world.y);
    if (p.sy < 240 || p.sx < -40 || p.sx > 1320) continue;
    const r = place.id === 'cay' ? 28 : 22;
    ctx.fillStyle = '#c4a36a';
    ctx.beginPath();
    ctx.ellipse(p.sx, p.sy + 6, r + 8, r * 0.42, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = place.id === 'wreck' ? '#3a3028' : '#2f4a34';
    ctx.beginPath();
    ctx.ellipse(p.sx, p.sy, r, r * 0.55, 0, 0, Math.PI * 2);
    ctx.fill();
    if (place.id === 'wreck') {
      ctx.strokeStyle = '#e7c39a';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(p.sx - 10, p.sy + 4);
      ctx.lineTo(p.sx + 12, p.sy - 8);
      ctx.stroke();
    }
    if (place.id === 'cay') {
      ctx.fillStyle = '#f4ead6';
      ctx.fillRect(p.sx - 1, p.sy - 18, 3, 16);
      ctx.beginPath();
      ctx.moveTo(p.sx + 2, p.sy - 16);
      ctx.lineTo(p.sx + 12, p.sy - 12);
      ctx.lineTo(p.sx + 2, p.sy - 8);
      ctx.fill();
    }
    plate(ctx, place.name.toUpperCase(), p.sx, p.sy - 28, 15);
  }
}

function paintRhumb(ctx, world) {
  ctx.save();
  ctx.setLineDash([5, 6]);
  ctx.lineWidth = 1.4;
  ctx.strokeStyle = 'rgba(215, 226, 122, 0.7)';
  for (const place of world.places) {
    const a = projectWorld(world.x, world.y, world.x, world.y);
    const b = projectWorld(place.x, place.y, world.x, world.y);
    ctx.beginPath();
    ctx.moveTo(a.sx + 30, a.sy - 10);
    ctx.lineTo(b.sx, b.sy);
    ctx.stroke();
  }
  ctx.restore();
}

function paintCompassRose(ctx, camX, camY) {
  const p = projectWorld(camX - 280, camY + 40, camX, camY);
  if (p.sy < 270 || p.sy > 590) return;
  ctx.save();
  ctx.translate(p.sx, p.sy);
  ctx.strokeStyle = 'rgba(215, 226, 122, 0.8)';
  ctx.fillStyle = 'rgba(215, 226, 122, 0.8)';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.arc(0, 0, 28, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(0, -34);
  ctx.lineTo(6, 0);
  ctx.lineTo(0, 34);
  ctx.lineTo(-6, 0);
  ctx.closePath();
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(0, -34);
  ctx.lineTo(5, -4);
  ctx.lineTo(0, 0);
  ctx.fill();
  ctx.font = '700 13px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('N', 0, -40);
  ctx.restore();
}

function paintWake(ctx, world) {
  ctx.strokeStyle = 'rgba(214, 226, 180, 0.45)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  world.wake.forEach((point, index) => {
    const p = projectWorld(point.x, point.y, world.x, world.y);
    if (index === 0) ctx.moveTo(p.sx, p.sy + 16);
    else ctx.lineTo(p.sx, p.sy + 16);
  });
  ctx.stroke();
}

export function paintCannonArcOnWater(ctx, world) {
  if (!world.aim || world.docked) return;
  const points = arcPoints(world.x, world.y, world.aim.x, world.aim.y, 18);
  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.lineWidth = 12;
  ctx.strokeStyle = 'rgba(10, 8, 6, 0.55)';
  traceArc(ctx, points, world, 7);
  ctx.stroke();
  ctx.lineWidth = 6;
  ctx.strokeStyle = world.rounds > 0 ? '#f7f3d2' : '#a89880';
  traceArc(ctx, points, world, 0);
  ctx.stroke();
  ctx.fillStyle = '#f7f3d2';
  points.forEach((point, index) => {
    if (index % 3 !== 0) return;
    const p = projectArc(point, world);
    ctx.beginPath();
    ctx.arc(p.sx, p.sy, 4, 0, Math.PI * 2);
    ctx.fill();
  });
  const end = projectArc(points[points.length - 1], world);
  ctx.strokeStyle = '#f7f3d2';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.arc(end.sx, end.sy, 16, 0, Math.PI * 2);
  ctx.stroke();
  const mid = projectArc(points[8], world);
  const yards = Math.round(world.aim.range);
  plate(ctx, `CANNON ARC · ${yards} YD`, mid.sx, mid.sy + 34, 22);
  ctx.restore();
  for (const shot of world.projectiles) {
    const u = Math.min(1, shot.t / shot.life);
    const sag = Math.sin(Math.min(1, u) * Math.PI) * 52;
    const p = projectWorld(shot.x, shot.y, world.x, world.y);
    ctx.fillStyle = shot.owner === 'player' ? '#f7f3d2' : '#7aa0e8';
    ctx.beginPath();
    ctx.arc(p.sx, p.sy + sag, 8, 0, Math.PI * 2);
    ctx.fill();
    if (shot.owner === 'player' && u < 0.35) {
      const muzzle = projectWorld(world.x, world.y, world.x, world.y);
      ctx.fillStyle = 'rgba(236, 228, 210, 0.4)';
      ctx.beginPath();
      ctx.ellipse(muzzle.sx + 48, muzzle.sy - 8, 16 + u * 50, 8, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

function traceArc(ctx, points, world, drop) {
  ctx.beginPath();
  points.forEach((point, index) => {
    const p = projectArc(point, world);
    const y = p.sy + drop;
    if (index === 0) ctx.moveTo(p.sx, y);
    else ctx.lineTo(p.sx, y);
  });
}

function projectArc(point, world) {
  const p = projectWorld(point.x, point.y, world.x, world.y);
  const sag = Math.sin(point.t * Math.PI) * 52;
  return { sx: p.sx, sy: p.sy + sag };
}

function paintSplashes(ctx, world) {
  for (const splash of world.splashes) {
    const p = projectWorld(splash.x, splash.y, world.x, world.y);
    const r = 8 + splash.age * 26;
    ctx.strokeStyle = `rgba(244, 234, 214, ${0.7 - splash.age * 0.4})`;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(p.sx, p.sy, r, r * 0.45, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
}

function paintEnemies(ctx, world) {
  for (const enemy of world.enemies) {
    const p = projectWorld(enemy.x, enemy.y, world.x, world.y);
    if (p.sy < 180 || p.sx < -30 || p.sx > 1310) continue;
    if (enemy.struck) {
      ctx.save();
      ctx.translate(p.sx, p.sy);
      ctx.fillStyle = '#1c1816';
      ctx.fillRect(-20, -4, 40, 8);
      ctx.fillStyle = '#f4ead6';
      ctx.fillRect(-2, -16, 3, 14);
      ctx.restore();
      plate(ctx, 'STRUCK HER COLOURS', p.sx, p.sy - 28, 16);
      continue;
    }
    drawShipUnderSail(ctx, p, enemy.heading, enemy.kind, 1, world.time);
    if (!enemy.horizon) {
      const yards = Math.round(yardsBetween(world.x, world.y, enemy.x, enemy.y));
      plate(ctx, `${enemy.name.toUpperCase()} · ${yards} YD`, p.sx + 78, p.sy - 78, 16);
    }
  }
}

function paintPlayer(ctx, world) {
  const p = projectWorld(world.x, world.y, world.x, world.y);
  const kick = world.recoil * 18;
  drawShipUnderSail(ctx, { ...p, sx: p.sx - kick }, world.heading, 'player', world.trim, world.time);

}

function paintHorizonCall(ctx, world) {
  const ketch = world.enemies.find((enemy) => enemy.horizon);
  if (!ketch) return;
  const p = projectWorld(ketch.x, ketch.y, world.x, world.y);
  const yards = yardsBetween(world.x, world.y, ketch.x, ketch.y);
  const labelX = Math.max(230, Math.min(1000, p.sx));
  drawEnemySailOnHorizon(ctx, `SAIL HO · ${ketch.name.toUpperCase()} · HORIZON`, labelX, Math.max(168, p.sy - 58));
}

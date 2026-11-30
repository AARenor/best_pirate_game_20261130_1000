// The charted sea: a horizon of distant sails above a drawn chart of reefs, currents and harbours.
import { drawHull, drawWake } from './ship.js';
import { shortPoint } from './wind.js';

export const VIEW_W = 1280;
export const VIEW_H = 720;
export const CHART_TOP = 168;
export const CHART_CY = 424;

export function createWorld() {
  return {
    width: 3200,
    height: 2400,
    ports: [
      { name: 'Gullhaven', x: 1500, y: 1120, note: 'Home harbour · the chart belongs here', price: { rum: 12, spice: 22, silk: 38 } },
      { name: 'Marrouq', x: 640, y: 1750, note: 'Spice quay · fine prices for pepper', price: { rum: 18, spice: 34, silk: 30 } },
      { name: 'Coldwater', x: 2540, y: 1810, note: 'Rum distillery · cheap barrels', price: { rum: 7, spice: 19, silk: 44 } },
    ],
    islands: [
      { x: 720, y: 700, r: 105, name: 'Gull Rocks' },
      { x: 2360, y: 700, r: 92, name: 'The Two Teeth' },
      { x: 1100, y: 2080, r: 115, name: 'Saffron Shoal' },
      { x: 2860, y: 1050, r: 86, name: 'Widow Reef' },
      { x: 2100, y: 1300, r: 62, name: 'Pewter Key' },
      { x: 350, y: 1240, r: 74, name: 'Mudfin Bank' },
    ],
  };
}

export function toScreen(cam, x, y) { return { x: x - cam.x + VIEW_W / 2, y: y - cam.y + CHART_CY }; }
export function toWorld(cam, x, y) { return { x: x + cam.x - VIEW_W / 2, y: y + cam.y - CHART_CY }; }

function horizonStrip(ctx, world, player, raiders, wind, t) {
  const g = ctx.createLinearGradient(0, 62, 0, CHART_TOP + 8);
  g.addColorStop(0, '#123c4a'); g.addColorStop(0.55, '#4f8790'); g.addColorStop(0.86, '#dbb87c'); g.addColorStop(1, '#0c3b48');
  ctx.fillStyle = g; ctx.fillRect(0, 62, VIEW_W, CHART_TOP - 62 + 8);
  const sunX = ((wind.dir * 220) % 1100) + 90;
  const glow = ctx.createRadialGradient(sunX, 128, 4, sunX, 128, 130);
  glow.addColorStop(0, 'rgba(255, 227, 165, .55)'); glow.addColorStop(1, 'rgba(255, 227, 165, 0)');
  ctx.fillStyle = glow; ctx.fillRect(sunX - 130, 0, 260, 200);
  ctx.fillStyle = 'rgba(8, 45, 56, .25)';
  for (let i = 0; i < 7; i++) {
    const cx = ((i * 233 + t * 4) % 1500) - 100;
    ctx.beginPath(); ctx.ellipse(cx, 96 + (i % 3) * 13, 95, 8, 0, 0, 7); ctx.fill();
  }
  ctx.strokeStyle = 'rgba(255, 225, 166, .65)'; ctx.lineWidth = 1.6;
  ctx.beginPath(); ctx.moveTo(0, 162); ctx.lineTo(VIEW_W, 162); ctx.stroke();
  ctx.strokeStyle = 'rgba(255, 240, 210, .3)';
  for (let i = 0; i < 26; i++) {
    const x = (i * 61 + (t * 9) % 61);
    ctx.beginPath(); ctx.moveTo(x, 165 + (i % 3) * 2); ctx.lineTo(x + 23, 165 + (i % 3) * 2); ctx.stroke();
  }
  // Distant silhouettes: raiders beyond the near water read as sails on the horizon.
  for (const enemy of raiders) {
    if (!enemy.alive) continue;
    const dx = enemy.x - player.x;
    const dy = enemy.y - player.y;
    let rel = Math.atan2(dy, dx) - player.heading;
    while (rel > Math.PI) rel -= Math.PI * 2;
    while (rel < -Math.PI) rel += Math.PI * 2;
    if (Math.abs(rel) > 1.25) continue;
    const sx = VIEW_W / 2 + Math.sin(rel) * 520;
    const size = 0.42 + Math.max(0, Math.min(0.5, (Math.hypot(dx, dy) - 300) / 1400));
    ctx.save();
    ctx.translate(sx, 157);
    ctx.scale(size, size);
    ctx.fillStyle = 'rgba(7, 38, 48, .8)';
    ctx.beginPath(); ctx.moveTo(-28, 0); ctx.lineTo(28, 0); ctx.lineTo(18, 7); ctx.lineTo(-18, 7); ctx.closePath(); ctx.fill();
    ctx.fillStyle = 'rgba(15, 49, 58, .85)';
    ctx.beginPath(); ctx.moveTo(0, -40); ctx.lineTo(18, -5); ctx.lineTo(0, -5); ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.moveTo(-2, -36); ctx.lineTo(-16, -7); ctx.lineTo(-2, -7); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = 'rgba(7, 38, 48, .85)';
    ctx.beginPath(); ctx.moveTo(0, -44); ctx.lineTo(0, 4); ctx.stroke();
    ctx.restore();
    ctx.font = 'bold 11px Georgia, serif';
    ctx.fillStyle = 'rgba(6, 28, 38, .7)';
    ctx.fillRect(sx - 62, 96, 124, 16);
    ctx.fillStyle = '#f2d9a6';
    ctx.textAlign = 'center';
    ctx.fillText('RAIDER SAIL ON HORIZON', sx, 108);
    ctx.textAlign = 'left';
  }
  ctx.font = '10px Georgia, serif';
  ctx.fillStyle = 'rgba(238, 220, 175, .7)';
  ctx.fillText(`HORIZON · WIND ${shortPoint(wind.dir)} · ${wind.speed.toFixed(0)} KNOTS`, 14, 152);
}

function drawChartGrid(ctx, cam, world) {
  const step = 160;
  ctx.save();
  ctx.strokeStyle = 'rgba(185, 225, 211, .10)';
  ctx.lineWidth = 1;
  const startX = Math.floor((cam.x - VIEW_W / 2) / step) * step;
  const endX = cam.x + VIEW_W / 2;
  const startY = Math.floor((cam.y - CHART_CY + CHART_TOP) / step) * step;
  const endY = cam.y + (-CHART_CY + VIEW_H);
  for (let x = startX; x <= endX; x += step) {
    const p = toScreen(cam, x, 0);
    ctx.beginPath(); ctx.moveTo(p.x, 0); ctx.lineTo(p.x, VIEW_H); ctx.stroke();
  }
  for (let y = startY; y <= endY; y += step) {
    const p = toScreen(cam, 0, y);
    if (p.y < CHART_TOP) continue;
    ctx.beginPath(); ctx.moveTo(0, p.y); ctx.lineTo(VIEW_W, p.y); ctx.stroke();
  }
  ctx.strokeStyle = 'rgba(214, 165, 82, .13)';
  const rose = toScreen(cam, 1600, 1200);
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2;
    ctx.beginPath(); ctx.moveTo(rose.x, rose.y); ctx.lineTo(rose.x + Math.cos(a) * 2400, rose.y + Math.sin(a) * 2400); ctx.stroke();
  }
  ctx.setLineDash([3, 9]);
  ctx.strokeStyle = 'rgba(255, 211, 117, .22)';
  for (let i = 0; i < world.ports.length; i++) {
    const a = world.ports[i];
    const b = world.ports[(i + 1) % world.ports.length];
    const pa = toScreen(cam, a.x, a.y);
    const pb = toScreen(cam, b.x, b.y);
    ctx.beginPath(); ctx.moveTo(pa.x, pa.y); ctx.lineTo(pb.x, pb.y); ctx.stroke();
  }
  ctx.setLineDash([]);
  ctx.fillStyle = 'rgba(185, 225, 211, .22)';
  ctx.font = '9px Georgia, serif';
  for (let x = startX; x <= endX; x += 320) {
    for (let y = startY; y <= endY; y += 320) {
      const p = toScreen(cam, x, y);
      if (p.y < CHART_TOP + 10 || p.y > VIEW_H - 50) continue;
      ctx.fillText(String(3 + ((x + y) / 160) % 9 | 0), p.x + 5, p.y - 4);
    }
  }
  if (rose.x > -200 && rose.x < VIEW_W + 200 && rose.y > CHART_TOP && rose.y < VIEW_H) {
    ctx.strokeStyle = 'rgba(214, 165, 82, .18)';
    ctx.beginPath(); ctx.arc(rose.x, rose.y, 78, 0, 7); ctx.stroke();
    ctx.beginPath(); ctx.arc(rose.x, rose.y, 58, 0, 7); ctx.stroke();
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      ctx.beginPath(); ctx.moveTo(rose.x, rose.y); ctx.lineTo(rose.x + Math.cos(a) * 78, rose.y + Math.sin(a) * 78); ctx.stroke();
    }
    ctx.fillStyle = 'rgba(236, 220, 180, .3)';
    ctx.font = 'bold 12px Georgia, serif'; ctx.fillText('N', rose.x - 4, rose.y - 86);
  }
  ctx.restore();
}

function drawWaves(ctx, cam, t) {
  ctx.save();
  ctx.strokeStyle = 'rgba(144, 213, 205, .17)';
  ctx.lineWidth = 1.1;
  for (let row = 0; row < 34; row++) {
    const y = CHART_TOP + 12 + row * 17;
    const shift = Math.sin(t * 0.5 + row) * 7;
    ctx.beginPath();
    for (let x = -20; x < VIEW_W + 20; x += 30) {
      const waveY = y + Math.sin(x * 0.021 + row * 1.7 + cam.x * 0.006 + t * 0.8) * 2.6;
      const waveX = x + shift - ((cam.x * 0.25) % 30);
      if (x === -20) ctx.moveTo(waveX, waveY); else ctx.lineTo(waveX, waveY);
      if ((x / 30) % 3 === 0) { ctx.moveTo(waveX + 13, waveY - 3); ctx.lineTo(waveX + 17, waveY - 5); ctx.moveTo(waveX + 17, waveY - 5); }
    }
    ctx.stroke();
  }
  ctx.restore();
}

function drawWindStreaks(ctx, cam, wind, t) {
  const speed = 16 + wind.speed * 2.4;
  const dx = Math.cos(wind.dir);
  const dy = Math.sin(wind.dir);
  ctx.save();
  ctx.lineCap = 'round';
  for (let i = 0; i < 22; i++) {
    const travel = t * speed + i * 137;
    const x = ((travel * dx + i * 211) % 1480 + 1480) % 1480 - 100;
    const y = CHART_TOP + 24 + ((i * 83 + travel * dy * 0.35) % 440 + 440) % 440;
    const len = 18 + (i % 4) * 8;
    ctx.strokeStyle = `rgba(190, 231, 216, ${0.08 + (i % 3) * 0.035})`;
    ctx.lineWidth = i % 5 === 0 ? 1.8 : 1;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.quadraticCurveTo(x + dx * len * 0.55, y + dy * len * 0.55 - 3, x + dx * len, y + dy * len);
    ctx.stroke();
    if (i % 5 === 0) {
      ctx.beginPath();
      ctx.moveTo(x + dx * len, y + dy * len);
      ctx.lineTo(x + dx * (len - 7) - dy * 3, y + dy * (len - 7) + dx * 3);
      ctx.moveTo(x + dx * len, y + dy * len);
      ctx.lineTo(x + dx * (len - 7) + dy * 3, y + dy * (len - 7) - dx * 3);
      ctx.stroke();
    }
  }
  ctx.restore();
}

function island(ctx, cam, item, t) {
  const p = toScreen(cam, item.x, item.y);
  if (p.x < -180 || p.x > VIEW_W + 180 || p.y < CHART_TOP - 180 || p.y > VIEW_H + 180) return;
  ctx.save();
  ctx.translate(p.x, p.y);
  ctx.strokeStyle = 'rgba(151, 206, 195, .18)';
  for (let k = 1; k <= 3; k++) {
    ctx.beginPath();
    for (let i = 0; i <= 40; i++) {
      const a = (i / 40) * Math.PI * 2;
      const rr = item.r + k * 15 + Math.sin(a * 5 + k) * 9;
      const px = Math.cos(a) * rr; const py = Math.sin(a) * rr * 0.72;
      if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    }
    ctx.stroke();
  }
  ctx.fillStyle = '#c2a76f';
  ctx.beginPath();
  for (let i = 0; i <= 36; i++) {
    const a = (i / 36) * Math.PI * 2;
    const rr = item.r * (1 + Math.sin(a * 4 + 1) * 0.08 + Math.cos(a * 7) * 0.04);
    if (i === 0) ctx.moveTo(Math.cos(a) * rr, Math.sin(a) * rr * 0.7); else ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr * 0.7);
  }
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#446b4b';
  ctx.beginPath(); ctx.ellipse(-6, -4, item.r * 0.72, item.r * 0.43, 0.2, 0, 7); ctx.fill();
  ctx.fillStyle = '#31553e';
  for (let i = 0; i < 5; i++) {
    const a = i * 1.9;
    const tx = Math.cos(a) * item.r * 0.45; const ty = Math.sin(a) * item.r * 0.26 - 3;
    ctx.beginPath(); ctx.moveTo(tx, ty - 15); ctx.lineTo(tx - 8, ty + 5); ctx.lineTo(tx + 8, ty + 5); ctx.closePath(); ctx.fill();
  }
  ctx.font = 'italic 12px Georgia, serif';
  ctx.fillStyle = 'rgba(240, 223, 182, .8)';
  ctx.textAlign = 'center';
  ctx.fillText(item.name, 0, -item.r * 0.7 - 10);
  ctx.textAlign = 'left';
  ctx.restore();
}

function harbour(ctx, cam, port, near, t) {
  const p = toScreen(cam, port.x, port.y);
  ctx.save();
  ctx.translate(p.x, p.y);
  if (near) {
    ctx.strokeStyle = `rgba(255, 211, 117, ${0.55 + Math.sin(t * 3) * 0.2})`;
    ctx.lineWidth = 2; ctx.setLineDash([9, 8]);
    ctx.beginPath(); ctx.arc(0, 0, 106, 0, 7); ctx.stroke(); ctx.setLineDash([]);
  }
  ctx.fillStyle = '#c8ad72';
  ctx.beginPath(); ctx.ellipse(0, 0, 80, 55, 0, 0, 7); ctx.fill();
  ctx.fillStyle = '#6d8056';
  ctx.beginPath(); ctx.ellipse(-6, -6, 60, 38, 0, 0, 7); ctx.fill();
  ctx.fillStyle = '#8a5a3d';
  for (let i = 0; i < 5; i++) {
    const bx = -42 + i * 21; const by = -22 + (i % 2) * 13;
    ctx.fillRect(bx, by, 15, 12);
    ctx.fillStyle = i % 2 ? '#c79a5c' : '#a8573c';
    ctx.beginPath(); ctx.moveTo(bx - 2, by); ctx.lineTo(bx + 8, by - 9); ctx.lineTo(bx + 17, by); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#8a5a3d';
  }
  ctx.fillStyle = '#7b5237'; ctx.fillRect(54, -8, 44, 9); ctx.fillRect(88, -4, 8, 34);
  ctx.strokeStyle = '#e2c68d'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(54, -8); ctx.lineTo(98, -8); ctx.stroke();
  ctx.fillStyle = '#f0dcac';
  ctx.font = 'bold 14px Georgia, serif'; ctx.textAlign = 'center';
  ctx.fillText(port.name.toUpperCase(), 0, -66);
  ctx.font = '10px Lato, sans-serif'; ctx.fillStyle = 'rgba(236, 220, 180, .75)';
  ctx.fillText(near ? 'PRESS E TO DOCK' : 'HARBOUR', 0, -52);
  ctx.textAlign = 'left';
  ctx.restore();
}

export function drawSea(ctx, cam, world, player, raiders, guns, wind, t) {
  horizonStrip(ctx, world, player, raiders, wind, t);
  const water = ctx.createLinearGradient(0, CHART_TOP, 0, VIEW_H);
  water.addColorStop(0, '#144b55'); water.addColorStop(0.55, '#0c3847'); water.addColorStop(1, '#072634');
  ctx.fillStyle = water; ctx.fillRect(0, CHART_TOP, VIEW_W, VIEW_H - CHART_TOP);
  drawChartGrid(ctx, cam, world);
  drawWindStreaks(ctx, cam, wind, t);
  drawWaves(ctx, cam, t);
  for (const item of world.islands) island(ctx, cam, item, t);
  for (const port of world.ports) harbour(ctx, cam, port, Math.hypot(port.x - player.x, port.y - player.y) < 120, t);

  ctx.save();
  ctx.beginPath(); ctx.rect(0, CHART_TOP, VIEW_W, VIEW_H - CHART_TOP - 44); ctx.clip();
  for (const enemy of raiders) {
    if (!enemy.alive) continue;
    const p = toScreen(cam, enemy.x, enemy.y);
    drawWake(ctx, p.x, p.y, enemy.heading, enemy.speed, t);
    drawHull(ctx, p.x, p.y, enemy.heading, 0.92, enemy.kind, t);
    ctx.fillStyle = 'rgba(6, 24, 32, .75)'; ctx.fillRect(p.x - 23, p.y - 43, 46, 5);
    ctx.fillStyle = '#d16548'; ctx.fillRect(p.x - 22, p.y - 42, 44 * (enemy.hp / enemy.maxHp), 3);
    ctx.font = 'bold 10px Lato, sans-serif'; ctx.textAlign = 'center';
    ctx.fillStyle = '#f2d9a6'; ctx.fillText(enemy.name.toUpperCase(), p.x, p.y - 48);
    ctx.textAlign = 'left';
  }
  const pp = toScreen(cam, player.x, player.y);
  drawWake(ctx, pp.x, pp.y, player.heading, player.speed, t);
  drawHull(ctx, pp.x, pp.y, player.heading, 1.05, player.kind, t);
  ctx.font = 'bold 11px Georgia, serif'; ctx.textAlign = 'center';
  ctx.fillStyle = '#f2d9a6'; ctx.fillText('SALT WREN · UNDER SAIL', pp.x, pp.y - 48);
  ctx.textAlign = 'left';
  ctx.save(); ctx.translate(pp.x, pp.y); ctx.rotate(t * 0.6);
  ctx.strokeStyle = 'rgba(136, 213, 200, .35)'; ctx.lineWidth = 1;
  ctx.beginPath(); ctx.arc(0, 0, 40, 0.2, 2.4); ctx.stroke();
  ctx.beginPath(); ctx.arc(0, 0, 40, 3.4, 5.6); ctx.stroke(); ctx.restore();
  ctx.restore();
}

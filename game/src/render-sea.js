// Charted dusk sea: horizon, rhumb lines, soundings, rose, islands, swell lines.

export const SEA_VIEW = {
  w: 1280,
  h: 800,
  horizon: 188,
  shipScreenX: 640,
  shipScreenY: 560,
};

export function projectSea(wx, wy, ship, view = SEA_VIEW) {
  const relX = wx - ship.x;
  const relY = wy - ship.y;
  const far = 920;
  const t = relY / far;
  const tc = t < -0.35 ? -0.35 : t > 1.05 ? 1.05 : t;
  const depth = tc < 0 ? tc : Math.pow(tc, 0.85);
  const y = view.shipScreenY + (view.horizon - view.shipScreenY) * (tc < 0 ? tc * 0.55 : depth);
  const persp = tc < 0 ? 1 : 1 - depth * 0.82;
  const scale = persp < 0.18 ? 0.18 : persp;
  const x = view.shipScreenX + relX * scale * 0.52;
  return { x, y, scale, t: tc };
}

export function unprojectSea(sx, sy, ship, view = SEA_VIEW) {
  const span = view.shipScreenY - view.horizon;
  const depth = (view.shipScreenY - sy) / span;
  const t = depth < 0 ? 0 : depth > 1 ? 1 : depth;
  const relY = Math.pow(t, 1 / 0.85) * 920;
  const persp = Math.max(0.18, 1 - t * 0.82);
  const relX = (sx - view.shipScreenX) / (persp * 0.52);
  return { x: ship.x + relX, y: ship.y + relY };
}

export function horizonPoint(worldX, worldY, ship, view = SEA_VIEW) {
  const bearing = Math.atan2(worldX - ship.x, worldY - ship.y);
  let x = view.shipScreenX + Math.sin(bearing) * 300;
  if (x < 300) x = 300;
  if (x > 980) x = 980;
  return { x, y: view.horizon - 2 };
}

export function drawChartedSea(ctx, sea, ship, swell, windHere, windFar) {
  const view = SEA_VIEW;
  const sky = ctx.createLinearGradient(0, 0, 0, view.horizon + 6);
  sky.addColorStop(0, '#16122c');
  sky.addColorStop(0.45, '#3a2754');
  sky.addColorStop(1, '#f0a06a');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, view.w, view.horizon + 8);

  ctx.fillStyle = 'rgba(255, 236, 220, 0.14)';
  ctx.beginPath();
  ctx.ellipse(180, 92, 54, 16, 0, 0, Math.PI * 2);
  ctx.ellipse(860, 78, 42, 12, 0, 0, Math.PI * 2);
  ctx.ellipse(1040, 110, 36, 11, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#ffe1b4';
  ctx.beginPath();
  ctx.arc(430, view.horizon + 2, 26, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255, 196, 120, 0.35)';
  ctx.beginPath();
  ctx.arc(430, view.horizon + 2, 52, 0, Math.PI * 2);
  ctx.fill();

  const seaGrad = ctx.createLinearGradient(0, view.horizon, 0, view.h);
  seaGrad.addColorStop(0, '#d4845a');
  seaGrad.addColorStop(0.07, '#3e6e6c');
  seaGrad.addColorStop(0.32, '#1a5560');
  seaGrad.addColorStop(1, '#0b2838');
  ctx.fillStyle = seaGrad;
  ctx.fillRect(0, view.horizon, view.w, view.h - view.horizon);

  ctx.fillStyle = 'rgba(232, 150, 90, 0.3)';
  ctx.beginPath();
  ctx.moveTo(430, view.horizon + 4);
  ctx.lineTo(360, view.h);
  ctx.lineTo(560, view.h);
  ctx.closePath();
  ctx.fill();

  drawRhumbLines(ctx, ship, view);
  drawShallows(ctx, sea, ship, view);
  drawSoundings(ctx, sea, ship, view);
  drawCompassRose(ctx, sea.rose, ship, view);
  drawIslands(ctx, sea, ship, view);
  drawSwellLines(ctx, swell, view);
  drawWindFeather(ctx, ship, windHere, 70, view.shipScreenY - 70);
  if (windFar) drawWindFeather(ctx, ship, windFar, 860, 280);
}

function drawRhumbLines(ctx, ship, view) {
  ctx.save();
  ctx.strokeStyle = 'rgba(243, 228, 196, 0.42)';
  ctx.lineWidth = 1.25;
  const y0 = Math.floor((ship.y - 180) / 100) * 100;
  for (let y = y0; y <= ship.y + 1000; y += 100) {
    const a = projectSea(ship.x - 980, y, ship, view);
    const b = projectSea(ship.x + 980, y, ship, view);
    if (a.y < view.horizon - 4 && b.y < view.horizon - 4) continue;
    ctx.beginPath();
    ctx.moveTo(a.x, Math.max(view.horizon, a.y));
    ctx.lineTo(b.x, Math.max(view.horizon, b.y));
    ctx.stroke();
  }
  const x0 = Math.floor((ship.x - 900) / 100) * 100;
  for (let x = x0; x <= ship.x + 900; x += 100) {
    const a = projectSea(x, ship.y - 200, ship, view);
    const b = projectSea(x, ship.y + 980, ship, view);
    ctx.beginPath();
    ctx.moveTo(a.x, Math.max(view.horizon, a.y));
    ctx.lineTo(b.x, Math.max(view.horizon, b.y));
    ctx.stroke();
  }
  ctx.restore();
}

function drawShallows(ctx, sea, ship, view) {
  for (const island of sea.islands) {
    const p = projectSea(island.x, island.y, ship, view);
    if (p.y < view.horizon || p.y > view.h + 20) continue;
    ctx.fillStyle = 'rgba(212, 148, 74, 0.38)';
    ctx.beginPath();
    ctx.ellipse(p.x, p.y, 54 * p.scale + 18, 22 * p.scale + 8, 0, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawSoundings(ctx, sea, ship, view) {
  ctx.fillStyle = 'rgba(255, 236, 210, 0.8)';
  ctx.font = '13px Georgia, Palatino, serif';
  ctx.textAlign = 'center';
  for (const sounding of sea.soundings) {
    const p = projectSea(sounding.x, sounding.y, ship, view);
    if (p.t < 0.05 || p.t > 0.92) continue;
    if (p.x < 280 || p.x > 1000) continue;
    ctx.fillText(String(sounding.n), p.x, p.y);
  }
}

function drawCompassRose(ctx, rose, ship, view) {
  const p = projectSea(rose.x, rose.y, ship, view);
  if (p.y < view.horizon + 10 || p.x < 280 || p.x > 1000) return;
  const r = 28 + p.scale * 18;
  ctx.save();
  ctx.translate(p.x, p.y);
  ctx.strokeStyle = 'rgba(255, 225, 168, 0.9)';
  ctx.fillStyle = 'rgba(255, 225, 168, 0.9)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(0, -r - 8);
  ctx.lineTo(5, -4);
  ctx.lineTo(-5, -4);
  ctx.closePath();
  ctx.fill();
  ctx.font = 'bold 14px Georgia, Palatino, serif';
  ctx.textAlign = 'center';
  ctx.fillText('N', 0, -r - 12);
  ctx.font = '11px Georgia, Palatino, serif';
  ctx.fillText('CHARTED SEA', 0, r + 16);
  ctx.restore();
}

function drawIslands(ctx, sea, ship, view) {
  for (const island of sea.islands) {
    const p = projectSea(island.x, island.y, ship, view);
    if (p.y < view.horizon + 6 || p.y > view.h - 40) continue;
    if (p.x < 270 || p.x > 1010) continue;
    if (Math.hypot(p.x - view.shipScreenX, p.y - view.shipScreenY) < 110) continue;
    const rw = 16 + 28 * p.scale;
    const rh = 8 + 12 * p.scale;
    ctx.fillStyle = '#c4843c';
    ctx.strokeStyle = '#2a160c';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(p.x, p.y, rw, rh, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#8a4e22';
    ctx.beginPath();
    ctx.ellipse(p.x - rw * 0.2, p.y - rh * 0.2, rw * 0.35, rh * 0.4, 0, 0, Math.PI * 2);
    ctx.fill();
    paintSeaLabel(ctx, island.name, p.x, p.y - rh - 10, 13, '#fff6e4');
  }
}

function drawSwellLines(ctx, swell, view) {
  ctx.save();
  ctx.strokeStyle = 'rgba(244, 239, 228, 0.42)';
  ctx.lineWidth = 2.4;
  for (let i = 0; i < 5; i++) {
    const base = view.horizon + 64 + i * 72;
    ctx.beginPath();
    for (let x = 260; x <= 1020; x += 12) {
      const y = base + Math.sin(x * 0.02 + swell.phase * 1.1 + i) * 5;
      if (x === 260) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();
  }
  ctx.restore();
}

function drawWindFeather(ctx, ship, wind, sx, sy) {
  const to = wind.from + Math.PI;
  const len = 28 + wind.knots;
  const dx = Math.sin(to) * len;
  const dy = -Math.cos(to) * len;
  ctx.save();
  ctx.translate(sx, sy);
  ctx.strokeStyle = '#ffe1a8';
  ctx.fillStyle = '#ffe1a8';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(dx, dy);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(dx, dy, 3.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.font = '12px Georgia, Palatino, serif';
  ctx.textAlign = 'left';
  ctx.fillText('WIND', 8, -8);
  ctx.restore();
  void ship;
}

function paintSeaLabel(ctx, text, x, y, size, fill) {
  ctx.font = `bold ${size}px Georgia, Palatino, serif`;
  ctx.textAlign = 'center';
  ctx.lineWidth = 4;
  ctx.strokeStyle = '#1a120c';
  ctx.strokeText(text, x, y);
  ctx.fillStyle = fill;
  ctx.fillText(text, x, y);
}

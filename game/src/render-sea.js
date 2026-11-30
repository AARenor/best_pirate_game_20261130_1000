// Charted dusk sea: horizon, rhumb ink, soundings, rose, islands, swell.
// Projection stays fixed so aim, wakes and the cannon arc land on the same water.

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
  drawSky(ctx, view, swell);
  drawSeaBody(ctx, view);
  drawSunPath(ctx, view);
  drawWaveRanks(ctx, view, swell);
  drawRhumbLines(ctx, ship, view);
  drawShallows(ctx, sea, ship, view);
  drawSoundings(ctx, sea, ship, view);
  drawCompassRose(ctx, sea.rose, ship, view);
  drawIslands(ctx, sea, ship, view);
  drawHeadlands(ctx, view);
  drawWindFeather(ctx, windHere, 78, view.shipScreenY - 78);
  if (windFar) drawWindFeather(ctx, windFar, 900, 268);
}

function drawSky(ctx, view, swell) {
  const sky = ctx.createLinearGradient(0, 0, 0, view.horizon + 8);
  sky.addColorStop(0, '#1a1430');
  sky.addColorStop(0.38, '#5a3a62');
  sky.addColorStop(0.72, '#e08a62');
  sky.addColorStop(1, '#ffd2a4');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, view.w, view.horizon + 10);

  ctx.fillStyle = 'rgba(255, 228, 206, 0.16)';
  puff(ctx, 168, 78, 70, 16);
  puff(ctx, 210, 70, 36, 12);
  puff(ctx, 980, 64, 58, 14);
  puff(ctx, 1048, 78, 40, 11);
  puff(ctx, 860, 96, 28, 8);

  const sunY = view.horizon + 4;
  const glow = ctx.createRadialGradient(468, sunY, 8, 468, sunY, 90);
  glow.addColorStop(0, 'rgba(255, 236, 196, 0.95)');
  glow.addColorStop(0.35, 'rgba(255, 176, 96, 0.45)');
  glow.addColorStop(1, 'rgba(255, 140, 70, 0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(468, sunY, 90, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#fff1d2';
  ctx.beginPath();
  ctx.arc(468, sunY - 2, 22, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffb15a';
  ctx.beginPath();
  ctx.arc(468, sunY + 6, 22, 0, Math.PI, false);
  ctx.fill();
  void swell;
}

function puff(ctx, x, y, rx, ry) {
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();
}

function drawSeaBody(ctx, view) {
  const sea = ctx.createLinearGradient(0, view.horizon, 0, view.h);
  sea.addColorStop(0, '#f0b48a');
  sea.addColorStop(0.05, '#c46a58');
  sea.addColorStop(0.14, '#3e6e78');
  sea.addColorStop(0.4, '#1a4e5c');
  sea.addColorStop(1, '#071c2c');
  ctx.fillStyle = sea;
  ctx.fillRect(0, view.horizon, view.w, view.h - view.horizon);

  ctx.strokeStyle = 'rgba(255, 214, 170, 0.85)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(274, view.horizon + 1);
  ctx.lineTo(1006, view.horizon + 1);
  ctx.stroke();
}

function drawSunPath(ctx, view) {
  ctx.save();
  const path = ctx.createLinearGradient(430, view.horizon, 520, view.h);
  path.addColorStop(0, 'rgba(255, 210, 150, 0.42)');
  path.addColorStop(1, 'rgba(255, 180, 90, 0)');
  ctx.fillStyle = path;
  ctx.beginPath();
  ctx.moveTo(448, view.horizon + 2);
  ctx.lineTo(488, view.horizon + 2);
  ctx.lineTo(620, view.h);
  ctx.lineTo(300, view.h);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawWaveRanks(ctx, view, swell) {
  ctx.save();
  for (let row = 0; row < 16; row++) {
    const t = row / 15;
    const y = view.horizon + 14 + Math.pow(t, 1.12) * (view.h - view.horizon - 36);
    const gap = 36 + t * 54;
    const alpha = 0.07 + t * 0.16;
    ctx.strokeStyle = `rgba(236, 224, 196, ${alpha})`;
    ctx.lineWidth = 1 + t * 1.3;
    for (let x = 250; x < 1060; x += gap) {
      const wob = Math.sin(x * 0.017 + swell.phase * 1.1 + row * 0.7) * (1.5 + t * 3.5);
      ctx.beginPath();
      ctx.moveTo(x, y + wob);
      ctx.quadraticCurveTo(x + gap * 0.45, y + wob - (2 + t * 3), x + gap * 0.82, y + wob + 1);
      ctx.stroke();
    }
  }
  ctx.restore();
}

function drawRhumbLines(ctx, ship, view) {
  ctx.save();
  ctx.strokeStyle = 'rgba(243, 226, 186, 0.34)';
  ctx.lineWidth = 1.15;
  ctx.setLineDash([7, 9]);
  const y0 = Math.floor((ship.y - 180) / 100) * 100;
  for (let y = y0; y <= ship.y + 1000; y += 100) {
    const a = projectSea(ship.x - 980, y, ship, view);
    const b = projectSea(ship.x + 980, y, ship, view);
    if (a.y < view.horizon - 4 && b.y < view.horizon - 4) continue;
    ctx.beginPath();
    ctx.moveTo(a.x, Math.max(view.horizon + 2, a.y));
    ctx.lineTo(b.x, Math.max(view.horizon + 2, b.y));
    ctx.stroke();
  }
  const x0 = Math.floor((ship.x - 900) / 100) * 100;
  for (let x = x0; x <= ship.x + 900; x += 100) {
    const a = projectSea(x, ship.y - 200, ship, view);
    const b = projectSea(x, ship.y + 980, ship, view);
    ctx.beginPath();
    ctx.moveTo(a.x, Math.max(view.horizon + 2, a.y));
    ctx.lineTo(b.x, Math.max(view.horizon + 2, b.y));
    ctx.stroke();
  }
  ctx.setLineDash([]);
  ctx.restore();
}

function drawShallows(ctx, sea, ship, view) {
  for (const island of sea.islands) {
    const p = projectSea(island.x, island.y, ship, view);
    if (p.y < view.horizon || p.y > view.h + 20) continue;
    ctx.fillStyle = 'rgba(214, 176, 110, 0.28)';
    ctx.beginPath();
    ctx.ellipse(p.x, p.y + 4, 48 * p.scale + 22, 16 * p.scale + 8, 0, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawSoundings(ctx, sea, ship, view) {
  ctx.fillStyle = 'rgba(255, 236, 210, 0.78)';
  ctx.font = '12px Georgia, Palatino, serif';
  ctx.textAlign = 'center';
  for (const sounding of sea.soundings) {
    const p = projectSea(sounding.x, sounding.y, ship, view);
    if (p.t < 0.08 || p.t > 0.9) continue;
    if (p.x < 290 || p.x > 990) continue;
    ctx.fillText(`${sounding.n}`, p.x, p.y);
  }
}

function drawCompassRose(ctx, rose, ship, view) {
  const p = projectSea(rose.x, rose.y, ship, view);
  if (p.y < view.horizon + 16 || p.x < 290 || p.x > 990) return;
  const r = 22 + p.scale * 16;
  ctx.save();
  ctx.translate(p.x, p.y);
  ctx.strokeStyle = 'rgba(255, 226, 176, 0.9)';
  ctx.fillStyle = 'rgba(255, 226, 176, 0.92)';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.28, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(0, -r - 7);
  ctx.lineTo(4.5, -3);
  ctx.lineTo(-4.5, -3);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(0, r * 0.72);
  ctx.lineTo(3, 2);
  ctx.lineTo(-3, 2);
  ctx.closePath();
  ctx.globalAlpha = 0.7;
  ctx.fill();
  ctx.globalAlpha = 1;
  ctx.font = 'bold 13px Georgia, Palatino, serif';
  ctx.textAlign = 'center';
  ctx.fillText('N', 0, -r - 10);
  ctx.restore();
}

const ISLAND_INK = {
  caldera: { sand: '#e2b56a', land: '#6a3a28', top: '#2f6a40', pier: true },
  cinder: { sand: '#d9a060', land: '#8a4030', top: '#c45a38', pier: false },
  ledger: { sand: '#f0d09a', land: '#c4a06a', top: '#3e7a48', pier: true },
  reed: { sand: '#d7c48a', land: '#6a8a48', top: '#2f6840', pier: false },
};

function drawIslands(ctx, sea, ship, view) {
  for (const island of sea.islands) {
    const p = projectSea(island.x, island.y, ship, view);
    if (p.y < view.horizon + 8 || p.y > view.h - 36) continue;
    if (p.x < 286 || p.x > 1000) continue;
    if (Math.hypot(p.x - view.shipScreenX, p.y - view.shipScreenY) < 120) continue;
    const ink = ISLAND_INK[island.id] || ISLAND_INK.cinder;
    const rw = 18 + 30 * p.scale;
    const rh = 8 + 13 * p.scale;
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.fillStyle = ink.sand;
    ctx.beginPath();
    blob(ctx, rw * 1.25, rh * 1.35, island.x);
    ctx.fill();
    ctx.fillStyle = ink.land;
    ctx.beginPath();
    blob(ctx, rw, rh, island.x + 3);
    ctx.fill();
    ctx.fillStyle = ink.top;
    ctx.beginPath();
    ctx.ellipse(-rw * 0.12, -rh * 0.15, rw * 0.42, rh * 0.46, 0, 0, Math.PI * 2);
    ctx.fill();
    if (ink.pier) {
      ctx.fillStyle = '#5a3a22';
      ctx.fillRect(rw * 0.35, rh * 0.1, rw * 0.7, 2.4);
    }
    ctx.restore();
    paintSeaLabel(ctx, island.name, p.x, p.y - rh - 12, 12, '#fff6e4');
  }
}

function blob(ctx, rx, ry, seed) {
  const n = 8;
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2 - Math.PI / 2;
    const wob = 0.78 + 0.24 * Math.sin(i * 1.7 + seed * 0.01);
    const x = Math.cos(a) * rx * wob;
    const y = Math.sin(a) * ry * wob;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
}

function drawHeadlands(ctx, view) {
  ctx.fillStyle = '#2a1c28';
  ctx.beginPath();
  ctx.moveTo(274, view.horizon + 2);
  ctx.lineTo(310, view.horizon - 16);
  ctx.lineTo(348, view.horizon - 8);
  ctx.lineTo(390, view.horizon - 22);
  ctx.lineTo(430, view.horizon - 4);
  ctx.lineTo(430, view.horizon + 2);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(900, view.horizon + 2);
  ctx.lineTo(930, view.horizon - 12);
  ctx.lineTo(970, view.horizon - 20);
  ctx.lineTo(1010, view.horizon - 6);
  ctx.lineTo(1010, view.horizon + 2);
  ctx.closePath();
  ctx.fill();
}

function drawWindFeather(ctx, wind, sx, sy) {
  const to = wind.from + Math.PI;
  const len = 26 + wind.knots * 0.8;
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
  ctx.moveTo(dx, dy);
  ctx.lineTo(dx - Math.sin(to + 0.5) * 8, dy + Math.cos(to + 0.5) * 8);
  ctx.lineTo(dx - Math.sin(to - 0.5) * 8, dy + Math.cos(to - 0.5) * 8);
  ctx.closePath();
  ctx.fill();
  ctx.font = '12px Georgia, Palatino, serif';
  ctx.textAlign = 'left';
  ctx.fillText('WIND', 8, -8);
  ctx.restore();
}

function paintSeaLabel(ctx, text, x, y, size, fill) {
  ctx.font = `bold ${size}px Georgia, Palatino, serif`;
  ctx.textAlign = 'center';
  ctx.lineWidth = 3.5;
  ctx.strokeStyle = '#1a120c';
  ctx.strokeText(text, x, y);
  ctx.fillStyle = fill;
  ctx.fillText(text, x, y);
}

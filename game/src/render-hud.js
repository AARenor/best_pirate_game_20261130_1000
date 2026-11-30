// Crew panel, cargo panel, wind rose, and the labels that sit on the water.

import { projectSea, SEA_VIEW } from './render-sea.js';
import { hullSpeed, knotsOf } from './sail-helm.js';
import { cargoWeight, speedLoss } from './cargo-trade.js';
import { reloadSeconds } from './cannon-arc.js';
import { compassFrom } from './wind-field.js';

export function drawCannonArcOnWater(ctx, points, ship) {
  const view = SEA_VIEW;
  const projected = [];
  for (const point of points) {
    const p = projectSea(point.x, point.y, ship, view);
    if (p.y < view.horizon - 2 || p.y > view.h - 8) continue;
    if (p.x < 40 || p.x > view.w - 40) continue;
    projected.push(p);
  }
  if (projected.length < 2) return null;
  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  strokeArc(ctx, projected, 3, 5, 'rgba(12, 8, 4, 0.45)', [], 22);
  strokeArc(ctx, projected, 0, 0, '#c47a18', [], 16);
  strokeArc(ctx, projected, 0, 0, '#ffc83a', [], 11);
  strokeArc(ctx, projected, 0, 0, '#fff6c4', [], 4);
  ctx.setLineDash([]);
  for (let i = 1; i < projected.length; i += 3) {
    const dot = projected[i];
    ctx.beginPath();
    ctx.arc(dot.x, dot.y, 6.5, 0, Math.PI * 2);
    ctx.fillStyle = '#2a160c';
    ctx.fill();
    ctx.strokeStyle = '#ffe9a0';
    ctx.lineWidth = 2;
    ctx.stroke();
  }
  const end = projected[projected.length - 1];
  ctx.strokeStyle = '#ffe9a0';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.ellipse(end.x, end.y, 28, 11, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.ellipse(end.x, end.y, 12, 4.5, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = 'rgba(255, 244, 220, 0.35)';
  ctx.beginPath();
  ctx.ellipse(end.x, end.y, 16, 6, 0, 0, Math.PI * 2);
  ctx.fill();
  const mid = projected[Math.min(projected.length - 1, Math.floor(projected.length * 0.42))];
  paintLabel(ctx, 'BROADSIDE', mid.x, mid.y - 36, 22, '#ffe14a');
  ctx.restore();
  return mid;
}

function strokeArc(ctx, projected, ox, oy, color, dash, width) {
  ctx.setLineDash(dash);
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.beginPath();
  ctx.moveTo(projected[0].x + ox, projected[0].y + oy);
  for (let i = 1; i < projected.length; i++) ctx.lineTo(projected[i].x + ox, projected[i].y + oy);
  ctx.stroke();

}

export function drawFlight(ctx, ball, splashList, marks, ship) {
  if (ball) {
    const p = projectSea(ball.x, ball.y, ship);
    ctx.save();
    ctx.fillStyle = 'rgba(255, 180, 80, 0.35)';
    ctx.beginPath();
    ctx.arc(p.x, p.y, 16, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#2a160c';
    ctx.beginPath();
    ctx.arc(p.x, p.y, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#ffe14a';
    ctx.lineWidth = 2.4;
    ctx.stroke();
    ctx.restore();
  }
  for (const splash of splashList) {
    const p = projectSea(splash.x, splash.y, ship);
    const grow = (1 - splash.life) * 36;
    ctx.strokeStyle = `rgba(255, 244, 220, ${splash.life})`;
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.ellipse(p.x, p.y, 14 + grow, 6 + grow * 0.35, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = `rgba(255, 210, 140, ${splash.life * 0.8})`;
    ctx.beginPath();
    ctx.ellipse(p.x, p.y, 7 + grow * 0.45, 3 + grow * 0.15, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  for (const mark of marks) {
    const p = projectSea(mark.x, mark.y, ship);
    paintLabel(ctx, mark.text, p.x, p.y - 48, 26, '#ffe14a');
  }
}

export function drawSeaLabels(ctx, shipPoint) {
  paintLabel(ctx, 'UNDER SAIL', shipPoint.x - 70, shipPoint.y + 70, 15, '#fff6e4');
}

export function paintLabel(ctx, text, x, y, size, fill) {
  ctx.font = `bold ${size}px Georgia, Palatino, serif`;
  ctx.textAlign = 'center';
  ctx.lineWidth = 5;
  ctx.strokeStyle = '#1a120c';
  ctx.strokeText(text, x, y);
  ctx.fillStyle = fill;
  ctx.fillText(text, x, y);
}

export function syncCrewPanel(crew, point, trim, cargo) {
  document.getElementById('crew-sails').textContent = String(crew.sails);
  document.getElementById('crew-guns').textContent = String(crew.guns);
  document.getElementById('crew-repair').textContent = String(crew.repair);
  const now = knotsOf(hullSpeed(point.efficiency, trim, crew.sails, cargoWeight(cargo)));
  const allSails = knotsOf(hullSpeed(point.efficiency, trim, 7, cargoWeight(cargo)));
  const gunsNow = reloadSeconds(crew.guns);
  const gunsHeavy = reloadSeconds(7);
  document.getElementById('crew-compare').textContent =
    `${now.toFixed(1)} kn now · ${allSails.toFixed(1)} kn if hands leave the guns · reload ${gunsNow.toFixed(1)}s (${gunsHeavy.toFixed(1)}s with the guns full)`;
}

export function syncCargoPanel(cargo, reach) {
  document.getElementById('cargo-salt').textContent = String(cargo.salt);
  document.getElementById('cargo-copper').textContent = String(cargo.copper);
  document.getElementById('cargo-powder').textContent = String(cargo.powder);
  document.getElementById('cargo-timber').textContent = String(Math.floor(cargo.timber));
  const loss = Math.round(speedLoss(cargo) * 100);
  document.getElementById('cargo-weight').textContent =
    `WEIGHT ${cargoWeight(cargo).toFixed(0)} · −${loss}% speed · arc ${Math.round(reach)}`;
  document.getElementById('cargo-coin').textContent = `COIN ${cargo.coin}`;
}

export function syncWindRose(wind, point, ship) {
  const helm = ship.helm < -0.1 ? 'HELM PORT' : ship.helm > 0.1 ? 'HELM STBD' : 'HELM ANSWERS';
  document.getElementById('wind-rose').textContent =
    `WIND FROM ${compassFrom(wind.from)} · ${wind.knots.toFixed(0)} kn`;
  document.getElementById('point-of-sail').textContent = point.name;
  document.getElementById('helm-readout').textContent = `${helm} · ${knotsOf(ship.speed).toFixed(1)} kn`;
}

export function syncSwellNote(ship, enemy) {
  document.getElementById('hull-readout').textContent = `HULL ${Math.max(0, Math.ceil(ship.hull))}`;
  document.getElementById('enemy-readout').textContent = `VELLUM ${Math.max(0, Math.ceil(enemy.hull))}`;
}

export function syncQuayHint(island) {
  const el = document.getElementById('quay-hint');
  el.textContent = island ? `E · ${island.name}` : 'Sail to a quay to trade. Ledger Isle stocks copper.';
}

export function drawChartMinimap(canvas, sea, ship, enemy) {
  const ctx = canvas.getContext('2d');
  const w = canvas.width;
  const h = canvas.height;
  ctx.fillStyle = '#0c2430';
  ctx.fillRect(0, 0, w, h);
  ctx.strokeStyle = '#e0c48a';
  ctx.lineWidth = 2;
  ctx.strokeRect(6, 6, w - 12, h - 12);
  ctx.font = 'bold 12px Georgia, Palatino, serif';
  ctx.fillStyle = '#ffe1a8';
  ctx.textAlign = 'left';
  ctx.fillText('CHART', 12, 22);
  ctx.textAlign = 'center';
  ctx.fillText('N', w / 2, 22);
  const mapX = (x) => 16 + (x / 2200) * (w - 32);
  const mapY = (y) => h - 16 - (y / 1600) * (h - 36);
  const marks = [
    ['C', 980, 340],
    ['R', 640, 960],
    ['L', 1720, 820],
    ['D', 1320, 1180],
  ];
  ctx.font = 'bold 13px Georgia, Palatino, serif';
  for (const [letter, x, y] of marks) {
    ctx.fillStyle = '#e0a060';
    ctx.beginPath();
    ctx.arc(mapX(x), mapY(y), 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#1a120c';
    ctx.fillText(letter, mapX(x), mapY(y) + 4);
  }
  const ex = mapX(enemy.x);
  const ey = mapY(enemy.y);
  ctx.fillStyle = '#e23b4a';
  ctx.fillRect(ex - 4, ey - 4, 8, 8);
  ctx.save();
  ctx.translate(mapX(ship.x), mapY(ship.y));
  ctx.rotate(ship.heading);
  ctx.fillStyle = '#f4efe2';
  ctx.beginPath();
  ctx.moveTo(0, -8);
  ctx.lineTo(5, 6);
  ctx.lineTo(-5, 6);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
  void sea;
}

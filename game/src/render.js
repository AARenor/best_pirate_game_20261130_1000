// Painted chart: graticule, soundings, reef hatching, island silhouettes and the
// little brass compass that makes the sea feel like a navigated document rather
// than an empty canvas. All coordinates are world coordinates until the last pass.

import { makeRandom } from './world.js';

const TWO_PI = Math.PI * 2;
const rng = makeRandom(9182);
const waveSeeds = Array.from({ length: 512 }, () => rng());

function visibleRange(camera, view, pad = 90) {
  return {
    left: camera.x - pad,
    top: camera.y - pad,
    right: camera.x + view.w + pad,
    bottom: camera.y + view.h + pad,
  };
}

function drawGraticule(ctx, range) {
  ctx.save();
  ctx.strokeStyle = 'rgba(196, 221, 205, .085)';
  ctx.lineWidth = 1;
  const step = 160;
  for (let x = Math.floor(range.left / step) * step; x < range.right; x += step) {
    ctx.beginPath();
    ctx.moveTo(x, range.top);
    ctx.lineTo(x, range.bottom);
    ctx.stroke();
  }
  for (let y = Math.floor(range.top / step) * step; y < range.bottom; y += step) {
    ctx.beginPath();
    ctx.moveTo(range.left, y);
    ctx.lineTo(range.right, y);
    ctx.stroke();
  }
  // rhumb lines from the old cartographer's rose
  ctx.strokeStyle = 'rgba(216, 170, 86, .055)';
  const originX = 220;
  const originY = 260;
  for (let i = 0; i < 16; i++) {
    const angle = (i / 16) * TWO_PI;
    ctx.beginPath();
    ctx.moveTo(originX, originY);
    ctx.lineTo(originX + Math.cos(angle) * 3600, originY + Math.sin(angle) * 3600);
    ctx.stroke();
  }
  ctx.restore();
}

function drawWaves(ctx, range, time) {
  ctx.save();
  ctx.strokeStyle = 'rgba(157, 210, 199, .18)';
  ctx.lineWidth = 1.1;
  let index = 0;
  const step = 96;
  for (let y = Math.floor(range.top / step) * step; y < range.bottom; y += step) {
    for (let x = Math.floor(range.left / step) * step; x < range.right; x += step) {
      const seed = waveSeeds[index++ % waveSeeds.length];
      const drift = Math.sin(time * 0.5 + seed * 6) * 2.5;
      const px = x + seed * 48 + drift;
      const py = y + ((seed * 137) % 80);
      ctx.beginPath();
      ctx.moveTo(px - 13, py);
      ctx.quadraticCurveTo(px - 5, py - 4, px + 2, py);
      ctx.quadraticCurveTo(px + 9, py + 4, px + 16, py);
      ctx.stroke();
    }
  }
  ctx.restore();
}

function drawSoundings(ctx, chart, range) {
  ctx.save();
  ctx.font = 'italic 9px Georgia, serif';
  ctx.fillStyle = 'rgba(191, 216, 204, .26)';
  ctx.textAlign = 'center';
  for (const mark of chart.soundings) {
    if (mark.x < range.left || mark.x > range.right || mark.y < range.top || mark.y > range.bottom) continue;
    ctx.fillText(String(mark.depth), mark.x, mark.y);
  }
  ctx.restore();
}

function drawShoals(ctx, chart, range) {
  ctx.save();
  for (const shoal of chart.shoals) {
    if (shoal.x + shoal.rx < range.left || shoal.x - shoal.rx > range.right ||
        shoal.y + shoal.ry < range.top || shoal.y - shoal.ry > range.bottom) continue;
    ctx.translate(shoal.x, shoal.y);
    ctx.rotate(shoal.rotation);
    ctx.strokeStyle = 'rgba(115, 191, 181, .36)';
    ctx.setLineDash([5, 5]);
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.ellipse(0, 0, shoal.rx, shoal.ry, 0, 0, TWO_PI);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.strokeStyle = 'rgba(142, 200, 188, .22)';
    for (let i = -shoal.rx * 0.6; i < shoal.rx * 0.7; i += 10) {
      ctx.beginPath();
      ctx.moveTo(i, -shoal.ry * 0.5);
      ctx.lineTo(i + 9, shoal.ry * 0.5);
      ctx.stroke();
    }
    ctx.rotate(-shoal.rotation);
    ctx.translate(-shoal.x, -shoal.y);
  }
  ctx.restore();
}

function islandPath(ctx, island, scale) {
  ctx.beginPath();
  island.vertices.forEach((vertex, index) => {
    const x = island.x + Math.cos(vertex.angle) * vertex.radius * vertex.radiusScale * scale;
    const y = island.y + Math.sin(vertex.angle) * vertex.radius * vertex.radiusScale * scale;
    if (index === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  });
  ctx.closePath();
}

function drawIsland(ctx, island, time) {
  island.vertices.forEach((vertex) => {
    if (vertex.radiusScale === undefined) vertex.radiusScale = 1;
  });
  ctx.save();
  ctx.strokeStyle = 'rgba(140, 194, 180, .32)';
  ctx.setLineDash([4, 6]);
  ctx.lineWidth = 1;
  for (const scale of [1.55, 1.32]) {
    islandPath(ctx, island, scale);
    ctx.stroke();
  }
  ctx.setLineDash([]);
  islandPath(ctx, island, 1.17);
  ctx.fillStyle = 'rgba(202, 178, 112, .55)';
  ctx.fill();
  islandPath(ctx, island, 1);
  const land = ctx.createLinearGradient(island.x - island.radius, island.y - island.radius, island.x + island.radius, island.y + island.radius);
  land.addColorStop(0, island.shade > 0.5 ? '#8b8157' : '#7a7552');
  land.addColorStop(1, '#4b5d45');
  ctx.fillStyle = land;
  ctx.fill();
  ctx.strokeStyle = 'rgba(24, 37, 27, .8)';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  // contour hatching and scrub
  ctx.save();
  ctx.beginPath();
  ctx.arc(island.x, island.y, island.radius * 0.88, 0, TWO_PI);
  ctx.clip();
  ctx.strokeStyle = 'rgba(233, 214, 157, .16)';
  for (let i = -island.radius; i < island.radius; i += 9) {
    ctx.beginPath();
    ctx.moveTo(island.x + i, island.y - island.radius);
    ctx.lineTo(island.x + i + island.radius * 0.6, island.y + island.radius);
    ctx.stroke();
  }
  ctx.restore();
  if (island.port) {
    // Brass Quay: piers, warehouses, a signal mast and a warm lantern.
    ctx.fillStyle = '#3c2b20';
    ctx.fillRect(island.x - 44, island.y - 15, 34, 16);
    ctx.fillRect(island.x - 6, island.y - 24, 30, 22);
    ctx.strokeStyle = '#d8aa56';
    ctx.lineWidth = 1;
    ctx.strokeRect(island.x - 44, island.y - 15, 34, 16);
    ctx.strokeRect(island.x - 6, island.y - 24, 30, 22);
    ctx.fillStyle = '#a66e3c';
    ctx.fillRect(island.x + 24, island.y + 6, 42, 7);
    ctx.fillRect(island.x + 56, island.y + 11, 8, 29);
    ctx.strokeStyle = '#e6c179';
    ctx.beginPath();
    ctx.moveTo(island.x + 12, island.y - 24);
    ctx.lineTo(island.x + 12, island.y - 55);
    ctx.stroke();
    ctx.fillStyle = '#f4d486';
    ctx.shadowColor = '#f4d486';
    ctx.shadowBlur = 12 + Math.sin(time * 2) * 3;
    ctx.beginPath();
    ctx.arc(island.x + 12, island.y - 56, 3.4, 0, TWO_PI);
    ctx.fill();
    ctx.shadowBlur = 0;
  } else {
    // palms and rocky teeth
    ctx.strokeStyle = 'rgba(23, 45, 35, .8)';
    ctx.lineWidth = 2;
    for (let i = 0; i < 5; i++) {
      const px = island.x + Math.cos(i * 1.9) * island.radius * 0.4;
      const py = island.y + Math.sin(i * 2.4) * island.radius * 0.4;
      ctx.beginPath();
      ctx.moveTo(px, py);
      ctx.lineTo(px + 3, py - 12);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(px + 3, py - 13, 5, 0, TWO_PI);
      ctx.stroke();
    }
  }
  ctx.font = 'bold 12px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillStyle = 'rgba(5, 18, 22, .75)';
  const width = ctx.measureText(island.name).width + 16;
  ctx.fillRect(island.x - width / 2, island.y + island.radius * 1.15, width, 17);
  ctx.fillStyle = island.port ? '#f0ce86' : '#e6dcc0';
  ctx.fillText(island.name, island.x, island.y + island.radius * 1.15 + 12);
  ctx.restore();
}

function drawChartLabels(ctx, chart, range) {
  ctx.save();
  ctx.textAlign = 'center';
  for (const label of chart.labels) {
    if (label.x < range.left - 300 || label.x > range.right + 300 ||
        label.y < range.top - 100 || label.y > range.bottom + 100) continue;
    ctx.translate(label.x, label.y);
    ctx.rotate(label.angle);
    ctx.font = `italic ${label.size}px Georgia, serif`;
    ctx.fillStyle = 'rgba(197, 219, 201, .20)';
    ctx.fillText(label.text, 0, 0);
    ctx.rotate(-label.angle);
    ctx.translate(-label.x, -label.y);
  }
  ctx.restore();
}

export function renderChart(ctx, chart, camera, view, time) {
  const { w, h, dpr } = view;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  const sea = ctx.createLinearGradient(0, 0, w, h);
  sea.addColorStop(0, '#0d3038');
  sea.addColorStop(0.48, '#123c42');
  sea.addColorStop(1, '#08232b');
  ctx.fillStyle = sea;
  ctx.fillRect(0, 0, w, h);

  ctx.save();
  ctx.translate(-camera.x + camera.shakeX, -camera.y + camera.shakeY);
  const range = visibleRange(camera, view);
  drawGraticule(ctx, range);
  drawWaves(ctx, range, time);
  drawSoundings(ctx, chart, range);
  drawShoals(ctx, chart, range);
  for (const island of chart.islands) {
    if (island.x + island.radius * 1.8 < range.left || island.x - island.radius * 1.8 > range.right ||
        island.y + island.radius * 1.8 < range.top || island.y - island.radius * 1.8 > range.bottom) continue;
    drawIsland(ctx, island, time);
  }
  drawChartLabels(ctx, chart, range);
  ctx.restore();
}

// Fixed chart furniture, drawn after the ships so it stays legible while sailing.
export function renderChartFurniture(ctx, view, wind, time) {
  const { dpr } = view;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  const x = 78;
  const y = 282;
  ctx.save();
  ctx.translate(x, y);
  ctx.strokeStyle = 'rgba(216, 170, 86, .72)';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.arc(0, 0, 40, 0, TWO_PI);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(0, 0, 31, 0, TWO_PI);
  ctx.stroke();
  for (let i = 0; i < 16; i++) {
    const angle = (i / 16) * TWO_PI;
    const length = i % 4 === 0 ? 37 : 32;
    ctx.beginPath();
    ctx.moveTo(Math.sin(angle) * 28, -Math.cos(angle) * 28);
    ctx.lineTo(Math.sin(angle) * length, -Math.cos(angle) * length);
    ctx.stroke();
  }
  ctx.fillStyle = 'rgba(216, 170, 86, .9)';
  ctx.font = 'bold 11px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('N', 0, -45);
  ctx.fillText('S', 0, 55);
  ctx.fillText('W', -49, 4);
  ctx.fillText('E', 49, 4);
  ctx.beginPath();
  ctx.moveTo(0, -27);
  ctx.lineTo(7, 0);
  ctx.lineTo(0, 27);
  ctx.lineTo(-7, 0);
  ctx.closePath();
  ctx.fillStyle = 'rgba(143, 211, 200, .85)';
  ctx.fill();
  ctx.restore();

  ctx.save();
  ctx.font = 'italic 11px Georgia, serif';
  ctx.fillStyle = 'rgba(226, 219, 188, .62)';
  ctx.textAlign = 'left';
  ctx.fillText('1 cable', 30, 340);
  ctx.strokeStyle = 'rgba(226, 219, 188, .6)';
  ctx.beginPath();
  ctx.moveTo(30, 347);
  ctx.lineTo(100, 347);
  ctx.moveTo(30, 343);
  ctx.lineTo(30, 351);
  ctx.moveTo(100, 343);
  ctx.lineTo(100, 351);
  ctx.stroke();
  ctx.fillText('wind: ' + wind.bearing(), 30, 365);
  ctx.restore();
}

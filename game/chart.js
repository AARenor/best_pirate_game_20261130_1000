// The charted sea: horizon silhouettes, rhumb lines, reefs and harbours drawn on ink-washed water.
import { drawCartographicDetail } from './cartography.js';
export const VIEW_W = 1280;
export const VIEW_H = 720;
export const SEA_TOP = 190;
export const SEA_BOTTOM = 648;
const INK = '#102b37';
const GOLD = '#f4c04a';

export function createChartWorld() {
  return {
    width: 3000,
    height: 2200,
    ports: [
      { name: 'Gullhaven', x: 1500, y: 1120, note: 'Home wharf · deliver the chart here', prices: { rum: 12, spice: 24, silk: 40 } },
      { name: 'Marrouq', x: 660, y: 1710, note: 'Spice quay · pepper sells high', prices: { rum: 19, spice: 37, silk: 29 } },
      { name: 'Coldwater', x: 2440, y: 1660, note: 'Rum stills · cheap barrels', prices: { rum: 7, spice: 20, silk: 46 } },
    ],
    islands: [
      { name: 'GULL ROCKS', x: 690, y: 690, r: 104, seed: 1 },
      { name: 'TWO TEETH', x: 2320, y: 700, r: 88, seed: 2 },
      { name: 'SAFFRON SHOAL', x: 1040, y: 1950, r: 116, seed: 3 },
      { name: 'WIDOW REEF', x: 2770, y: 1110, r: 82, seed: 4 },
      { name: 'PEWTER KEY', x: 2050, y: 1270, r: 64, seed: 5 },
      { name: "SHARK'S TEETH", x: 1830, y: 1020, r: 68, seed: 7 },
    ],
  };
}

export function toScreen(cam, x, y) { return { x: x - cam.x + VIEW_W / 2, y: y - cam.y + 385 }; }
export function toWorld(cam, x, y) { return { x: x + cam.x - VIEW_W / 2, y: y + cam.y - 385 }; }

export function drawSky(ctx, wind, player, raiders, time) {
  const g = ctx.createLinearGradient(0, 84, 0, SEA_TOP + 10);
  g.addColorStop(0, '#123f53');
  g.addColorStop(.52, '#3f8190');
  g.addColorStop(.86, '#e7a964');
  g.addColorStop(1, '#f6cb7d');
  ctx.fillStyle = g;
  ctx.fillRect(0, 84, VIEW_W, SEA_TOP - 84 + 10);
  const sunX = 180 + (wind.dir * 130) % 940;
  const glow = ctx.createRadialGradient(sunX, 158, 8, sunX, 158, 150);
  glow.addColorStop(0, 'rgba(255,236,170,.8)');
  glow.addColorStop(1, 'rgba(255,236,170,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(sunX - 150, 84, 300, 150);
  ctx.fillStyle = 'rgba(9,45,60,.23)';
  for (let i = 0; i < 8; i++) {
    const cx = ((i * 219 + time * 5) % 1500) - 110;
    ctx.beginPath();
    ctx.ellipse(cx, 112 + (i % 3) * 16, 100, 9, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.strokeStyle = 'rgba(255,238,198,.85)';
  ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(0, SEA_TOP); ctx.lineTo(VIEW_W, SEA_TOP); ctx.stroke();

  // Enemy sails on the horizon, keyed to the direction the player is facing.
  for (const enemy of raiders) {
    if (!enemy.alive) continue;
    let rel = Math.atan2(enemy.y - player.y, enemy.x - player.x) - player.heading;
    while (rel > Math.PI) rel -= Math.PI * 2;
    while (rel < -Math.PI) rel += Math.PI * 2;
    if (Math.abs(rel) > 1.15) continue;
    const sx = 640 + Math.sin(rel) * 480;
    const distance = Math.hypot(enemy.x - player.x, enemy.y - player.y);
    const scale = 0.8 + Math.min(0.55, distance / 1500);
    ctx.save();
    ctx.translate(sx, SEA_TOP - 1);
    ctx.scale(scale, scale);
    ctx.fillStyle = '#0c2c39';
    ctx.strokeStyle = '#0c2c39';
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(-38, 0); ctx.lineTo(38, 0); ctx.lineTo(27, 10); ctx.lineTo(-27, 10); ctx.closePath(); ctx.fill();
    ctx.beginPath();
    if (enemy.kind === 0) { ctx.moveTo(2, -54); ctx.lineTo(30, -8); ctx.lineTo(2, -8); ctx.closePath(); }
    else if (enemy.kind === 1) { ctx.moveTo(-3, -50); ctx.lineTo(26, -11); ctx.lineTo(-3, -11); ctx.closePath(); ctx.moveTo(-4, -40); ctx.lineTo(-26, -10); ctx.lineTo(-4, -10); ctx.closePath(); }
    else { ctx.moveTo(0, -62); ctx.lineTo(32, -7); ctx.lineTo(-32, -7); ctx.closePath(); }
    ctx.fill();
    ctx.beginPath(); ctx.moveTo(0, -70); ctx.lineTo(0, 8); ctx.stroke();
    ctx.restore();
    ctx.fillStyle = 'rgba(10,29,41,.93)';
    ctx.fillRect(sx - 112, 100, 224, 34);
    ctx.strokeStyle = GOLD; ctx.lineWidth = 2;
    ctx.strokeRect(sx - 112, 100, 224, 34);
    ctx.fillStyle = GOLD;
    ctx.font = 'bold 17px "Trebuchet MS", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(`RAIDER SAIL · ${enemy.name.toUpperCase()}`, sx, 122);
    ctx.textAlign = 'left';
  }
}

function drawChartGrid(ctx, cam, world, time) {
  ctx.save();
  ctx.beginPath(); ctx.rect(0, SEA_TOP, VIEW_W, SEA_BOTTOM - SEA_TOP); ctx.clip();
  ctx.fillStyle = '#12677c';
  ctx.fillRect(0, SEA_TOP, VIEW_W, SEA_BOTTOM - SEA_TOP);
  const wash = ctx.createLinearGradient(0, SEA_TOP, 0, SEA_BOTTOM);
  wash.addColorStop(0, 'rgba(86,190,196,.32)');
  wash.addColorStop(1, 'rgba(4,43,61,.55)');
  ctx.fillStyle = wash; ctx.fillRect(0, SEA_TOP, VIEW_W, SEA_BOTTOM - SEA_TOP);

  ctx.strokeStyle = 'rgba(235,245,224,.18)'; ctx.lineWidth = 1;
  const step = 150;
  const left = cam.x - VIEW_W / 2, right = cam.x + VIEW_W / 2;
  for (let x = Math.floor(left / step) * step; x <= right; x += step) {
    const sx = toScreen(cam, x, 0).x;
    ctx.beginPath(); ctx.moveTo(sx, SEA_TOP); ctx.lineTo(sx, SEA_BOTTOM); ctx.stroke();
  }
  const top = cam.y - 385 + SEA_TOP, bottom = cam.y - 385 + SEA_BOTTOM;
  for (let y = Math.floor(top / step) * step; y <= bottom; y += step) {
    const sy = toScreen(cam, 0, y).y;
    ctx.beginPath(); ctx.moveTo(0, sy); ctx.lineTo(VIEW_W, sy); ctx.stroke();
  }
  ctx.strokeStyle = 'rgba(244,192,74,.18)';
  for (let i = 0; i < 16; i++) {
    const a = i * Math.PI / 8;
    const p = toScreen(cam, 1600, 1200);
    ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(p.x + Math.cos(a) * 3400, p.y + Math.sin(a) * 3400); ctx.stroke();
  }
  // Short wave dashes give the water a hand-drawn texture that survives shrinking.
  ctx.strokeStyle = 'rgba(229,245,232,.42)'; ctx.lineWidth = 2;
  for (let i = 0; i < 110; i++) {
    const wx = ((i * 271 + time * 16) % 3400) - 300;
    const wy = ((i * 173 + Math.floor(i / 7) * 60) % 2200) - 100;
    const p = toScreen(cam, wx, wy);
    if (p.x < -30 || p.x > VIEW_W + 30 || p.y < SEA_TOP || p.y > SEA_BOTTOM) continue;
    ctx.beginPath();
    ctx.moveTo(p.x - 10, p.y); ctx.quadraticCurveTo(p.x - 4, p.y - 5, p.x + 2, p.y);
    ctx.quadraticCurveTo(p.x + 8, p.y + 5, p.x + 14, p.y);
    ctx.stroke();
  }
  ctx.restore();
}

function drawIslands(ctx, cam, world) {
  for (const isle of world.islands) {
    const p = toScreen(cam, isle.x, isle.y);
    if (p.x < -180 || p.x > VIEW_W + 180 || p.y < SEA_TOP - 100 || p.y > SEA_BOTTOM + 100) continue;
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.fillStyle = '#d9a85c';
    ctx.strokeStyle = INK; ctx.lineWidth = 4;
    ctx.beginPath();
    for (let i = 0; i <= 22; i++) {
      const a = i / 22 * Math.PI * 2;
      const r = isle.r * (0.78 + 0.18 * Math.sin(i * 2.3 + isle.seed) + 0.09 * Math.cos(i * 4.1));
      const x = Math.cos(a) * r, y = Math.sin(a) * r * 0.7;
      if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#5c8b58';
    ctx.beginPath(); ctx.ellipse(-isle.r * .15, -isle.r * .1, isle.r * .48, isle.r * .25, -.2, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = 'rgba(16,43,55,.5)'; ctx.lineWidth = 2;
    for (let i = -2; i <= 2; i++) {
      ctx.beginPath(); ctx.moveTo(-isle.r * .55, i * 11); ctx.lineTo(isle.r * .5, i * 11 - 8); ctx.stroke();
    }
    ctx.fillStyle = INK;
    ctx.font = 'bold 13px "Trebuchet MS", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(isle.name, 0, isle.r * .7 + 17);
    ctx.textAlign = 'left';
    ctx.restore();
  }
}

function drawPorts(ctx, cam, world, time) {
  for (const port of world.ports) {
    const p = toScreen(cam, port.x, port.y);
    if (p.x < -100 || p.x > VIEW_W + 100 || p.y < SEA_TOP || p.y > SEA_BOTTOM) continue;
    ctx.save(); ctx.translate(p.x, p.y);
    const pulse = 1 + Math.sin(time * 2.4) * .08;
    ctx.strokeStyle = 'rgba(244,192,74,.85)'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(0, 0, 31 * pulse, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = '#f4e3bd'; ctx.strokeStyle = INK; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(0, 0, 22, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#c95535';
    ctx.beginPath(); ctx.moveTo(-11, 5); ctx.lineTo(0, -11); ctx.lineTo(11, 5); ctx.closePath(); ctx.fill();
    ctx.fillRect(-9, 5, 18, 8);
    ctx.font = 'bold 15px "Trebuchet MS", sans-serif';
    ctx.fillStyle = INK; ctx.textAlign = 'center';
    ctx.fillText(port.name.toUpperCase(), 0, 46);
    ctx.textAlign = 'left'; ctx.restore();
  }
}

export function drawChart(ctx, cam, world, time, portsVisible = true) {
  drawChartGrid(ctx, cam, world, time);
  drawCartographicDetail(ctx, cam, world, (x, y) => toScreen(cam, x, y));
  drawIslands(ctx, cam, world);
  if (portsVisible) drawPorts(ctx, cam, world, time);
}

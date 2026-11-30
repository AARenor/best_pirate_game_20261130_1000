// Gunnery: a readable dotted cannon arc, weighty shells, smoke and impact flashes.
import { clamp } from './wind.js';

export function createGuns() {
  return { aim: { x: 1850, y: 760 }, cooldown: 0, reload: 1.0, shells: [], puffs: [], flashes: [], hits: [], shots: 0, strikes: 0, shake: 0 };
}

export function pointGuns(guns, x, y) { guns.aim.x = x; guns.aim.y = y; }

export function cannonReload(crew) { return clamp(1.08 - crew.gunners * .13, .42, 1.08); }
export function cannonPower(crew) { return 26 + crew.gunners * 4; }

export function fireCannons(guns, player, crew, audio, target) {
  if (guns.cooldown > 0) return false;
  guns.cooldown = cannonReload(crew);
  guns.reload = guns.cooldown;
  const dx = target.x - player.x, dy = target.y - player.y;
  const range = Math.hypot(dx, dy);
  if (range < 40) return false;
  const speed = clamp(range * 1.05, 240, 520);
  const flight = range / speed;
  guns.shells.push({
    from: 'player', sx: player.x, sy: player.y, tx: target.x, ty: target.y,
    t: 0, duration: Math.max(.32, flight), power: cannonPower(crew), arc: clamp(range / 460, .45, 1.2),
  });
  guns.shots++;
  guns.shake = 6;
  for (let i = 0; i < 6; i++) {
    guns.puffs.push({ x: player.x + Math.cos(player.heading) * 48, y: player.y + Math.sin(player.heading) * 48, vx: Math.cos(player.heading) * (24 + Math.random() * 60) + (Math.random() - .5) * 40, vy: Math.sin(player.heading) * (24 + Math.random() * 60) + (Math.random() - .5) * 40, r: 8 + Math.random() * 12, life: .7 });
  }
  if (audio) audio.boom();
  return true;
}

export function enemyVolley(enemy, target, guns) {
  guns.shells.push({
    from: 'enemy', sx: enemy.x, sy: enemy.y, tx: target.x + (Math.random() - .5) * 40, ty: target.y + (Math.random() - .5) * 40,
    t: 0, duration: .85, power: 8 + Math.floor(enemy.kind * 2), arc: .8,
  });
}

export function advanceCannons(guns, dt, onImpact) {
  guns.cooldown = Math.max(0, guns.cooldown - dt);
  guns.shake = Math.max(0, guns.shake - dt * 22);
  for (let i = guns.shells.length - 1; i >= 0; i--) {
    const shell = guns.shells[i];
    shell.t += dt;
    if (shell.t >= shell.duration) {
      guns.shells.splice(i, 1);
      guns.flashes.push({ x: shell.tx, y: shell.ty, life: .46, from: shell.from });
      onImpact(shell);
    }
  }
  for (let i = guns.puffs.length - 1; i >= 0; i--) {
    const p = guns.puffs[i];
    p.x += p.vx * dt; p.y += p.vy * dt; p.r += dt * 20; p.life -= dt;
    if (p.life <= 0) guns.puffs.splice(i, 1);
  }
  for (let i = guns.flashes.length - 1; i >= 0; i--) {
    guns.flashes[i].life -= dt;
    if (guns.flashes[i].life <= 0) guns.flashes.splice(i, 1);
  }
  for (let i = guns.hits.length - 1; i >= 0; i--) {
    guns.hits[i].t += dt;
    if (guns.hits[i].t > 1.15) guns.hits.splice(i, 1);
  }
}

function arcPoint(a, b, t, height) {
  // Lift the parabola on screen: this makes the cannon arc legible on a flat chart.
  return { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t - 4 * height * t * (1 - t) };
}

export function drawAimingArc(ctx, from, to, ready, time) {
  const distance = Math.hypot(to.x - from.x, to.y - from.y);
  const height = clamp(distance * .27, 34, 145);
  ctx.save();
  ctx.lineCap = 'round';
  ctx.shadowColor = 'rgba(8,22,32,.85)'; ctx.shadowBlur = 8;
  ctx.strokeStyle = ready ? 'rgba(9,31,42,.75)' : 'rgba(120,138,141,.55)';
  ctx.lineWidth = 9;
  ctx.beginPath();
  for (let i = 0; i <= 28; i++) {
    const p = arcPoint(from, to, i / 28, height);
    if (i === 0) ctx.moveTo(p.x, p.y); else ctx.lineTo(p.x, p.y);
  }
  ctx.stroke();
  ctx.shadowBlur = 0;
  ctx.strokeStyle = ready ? '#f4c04a' : '#96a9a6';
  ctx.lineWidth = 4;
  ctx.setLineDash([13, 9]);
  ctx.lineDashOffset = -time * 46;
  ctx.stroke();
  ctx.setLineDash([]);
  if (ready) {
    ctx.strokeStyle = '#f4e3bd'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(to.x, to.y, 17, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(to.x - 27, to.y); ctx.lineTo(to.x - 9, to.y);
    ctx.moveTo(to.x + 9, to.y); ctx.lineTo(to.x + 27, to.y);
    ctx.moveTo(to.x, to.y - 27); ctx.lineTo(to.x, to.y - 9);
    ctx.moveTo(to.x, to.y + 9); ctx.lineTo(to.x, to.y + 27);
    ctx.stroke();
    ctx.font = 'bold 14px "Trebuchet MS", sans-serif';
    const label = `CANNON ARC · ${Math.round(distance * 1.4)} m`;
    const w = ctx.measureText(label).width + 16;
    ctx.fillStyle = 'rgba(10,29,41,.9)';
    ctx.fillRect(to.x - w / 2, to.y + 24, w, 23);
    ctx.fillStyle = '#f4c04a'; ctx.textAlign = 'center';
    ctx.fillText(label, to.x, to.y + 40); ctx.textAlign = 'left';
  }
  ctx.restore();
}

export function drawShells(ctx, guns, toScreen) {
  for (const p of guns.puffs) {
    const s = toScreen(p.x, p.y);
    ctxFillCircle(ctx, s.x, s.y, p.r, `rgba(238,231,210,${clamp(p.life, 0, .7)})`);
  }
  for (const shell of guns.shells) {
    const t = clamp(shell.t / shell.duration, 0, 1);
    const a = toScreen(shell.sx, shell.sy), b = toScreen(shell.tx, shell.ty);
    const p = arcPoint(a, b, t, Math.hypot(b.x - a.x, b.y - a.y) * shell.arc * .26);
    const trail = arcPoint(a, b, Math.max(0, t - .06), Math.hypot(b.x - a.x, b.y - a.y) * shell.arc * .26);
    ctx.strokeStyle = shell.from === 'player' ? 'rgba(244,192,74,.8)' : 'rgba(201,85,53,.8)';
    ctx.lineWidth = 5;
    ctx.beginPath(); ctx.moveTo(trail.x, trail.y); ctx.lineTo(p.x, p.y); ctx.stroke();
    ctxFillCircle(ctx, p.x, p.y, 7, shell.from === 'player' ? '#142734' : '#7a261c');
  }
  for (const flash of guns.flashes) {
    const s = toScreen(flash.x, flash.y);
    const fade = flash.life / .46;
    ctx.strokeStyle = flash.from === 'player' ? `rgba(255,215,110,${fade})` : `rgba(238,112,78,${fade})`;
    ctx.lineWidth = 5;
    for (let i = 0; i < 8; i++) {
      const a = i * Math.PI / 4 + (1 - fade) * .5;
      ctx.beginPath();
      ctx.moveTo(s.x + Math.cos(a) * 10, s.y + Math.sin(a) * 10);
      ctx.lineTo(s.x + Math.cos(a) * (18 + (1 - fade) * 32), s.y + Math.sin(a) * (18 + (1 - fade) * 32));
      ctx.stroke();
    }
  }
}

function ctxFillCircle(ctx, x, y, r, color) {
  if (!ctx) return;
  ctx.fillStyle = color;
  ctx.beginPath(); ctx.arc(x, y, Math.max(1, r), 0, Math.PI * 2); ctx.fill();
}

export function drawHitLabels(ctx, hits, toScreen) {
  for (const hit of hits) {
    const p = toScreen(hit.x, hit.y);
    ctx.globalAlpha = clamp(1 - hit.t / 1.15, 0, 1);
    ctx.font = `bold ${hit.strike ? 30 : 24}px "Trebuchet MS", sans-serif`;
    ctx.textAlign = 'center';
    ctx.lineWidth = 6; ctx.strokeStyle = '#102b37';
    ctx.strokeText(hit.text, p.x, p.y - hit.t * 30);
    ctx.fillStyle = hit.strike ? '#f4c04a' : '#f4e3bd';
    ctx.fillText(hit.text, p.x, p.y - hit.t * 30);
    ctx.textAlign = 'left'; ctx.globalAlpha = 1;
  }
}

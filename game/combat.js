// Cannon work: a visible arc on the water, shells with weight, smoke, splashes and damage.
export function createGuns() {
  return {
    cooldown: 0, aim: { x: 1800, y: 950 }, shells: [], splashes: [], smoke: [], hitLabels: [],
    shake: 0, muzzle: 0, hitFlash: 0, shotsFired: 0, hits: 0,
  };
}

export function pointGuns(guns, worldX, worldY, ship) {
  const dx = worldX - ship.x;
  const dy = worldY - ship.y;
  const d = Math.hypot(dx, dy) || 1;
  const range = Math.min(360, d);
  guns.aim.x = ship.x + (dx / d) * range;
  guns.aim.y = ship.y + (dy / d) * range;
}

export function fireCannons(guns, ship, crew, audio, hullBonus) {
  if (guns.cooldown > 0) return false;
  guns.cooldown = Math.max(0.42, 1.05 - crew.gunner * 0.13);
  guns.shotsFired++;
  const dx = guns.aim.x - ship.x;
  const dy = guns.aim.y - ship.y;
  const d = Math.hypot(dx, dy) || 1;
  const sideX = -Math.sin(ship.heading);
  const sideY = Math.cos(ship.heading);
  for (const offset of [-1, 1]) {
    const sx = ship.x + sideX * 11 * offset;
    const sy = ship.y + sideY * 11 * offset;
    guns.shells.push({
      sx, sy,
      tx: guns.aim.x + sideX * 10 * offset,
      ty: guns.aim.y + sideY * 10 * offset,
      t: 0,
      duration: 0.25 + d / 900,
      from: 'player',
      power: (9 + crew.gunner * 2) * hullBonus,
    });
    guns.smoke.push({ x: sx, y: sy, t: 0, from: 'player', seed: offset + 2 });
  }
  guns.shake = 7;
  guns.muzzle = 0.13;
  audio.boom();
  return true;
}

export function enemyVolley(enemy, player, guns) {
  const lead = 0.28;
  const tx = player.x + Math.cos(player.heading) * player.speed * lead;
  const ty = player.y + Math.sin(player.heading) * player.speed * lead;
  guns.shells.push({ sx: enemy.x, sy: enemy.y, tx, ty, t: 0, duration: 0.55, from: 'enemy', power: 9 });
  guns.smoke.push({ x: enemy.x, y: enemy.y, t: 0, from: 'enemy', seed: 1 });
}

export function advanceCannons(guns, dt, onImpact) {
  guns.cooldown = Math.max(0, guns.cooldown - dt);
  guns.shake *= Math.max(0, 1 - dt * 9);
  guns.muzzle = Math.max(0, guns.muzzle - dt);
  guns.hitFlash = Math.max(0, guns.hitFlash - dt);
  for (let i = guns.shells.length - 1; i >= 0; i--) {
    const shell = guns.shells[i];
    shell.t += dt / shell.duration;
    if (shell.t >= 1) {
      guns.shells.splice(i, 1);
      guns.splashes.push({ x: shell.tx, y: shell.ty, t: 0, from: shell.from });
      guns.smoke.push({ x: shell.tx, y: shell.ty, t: 0.18, from: shell.from, seed: 4 });
      onImpact(shell);
    }
  }
  for (let i = guns.splashes.length - 1; i >= 0; i--) {
    guns.splashes[i].t += dt;
    if (guns.splashes[i].t > 0.9) guns.splashes.splice(i, 1);
  }
  for (let i = guns.smoke.length - 1; i >= 0; i--) {
    guns.smoke[i].t += dt;
    if (guns.smoke[i].t > 1.25) guns.smoke.splice(i, 1);
  }
  for (let i = guns.hitLabels.length - 1; i >= 0; i--) {
    guns.hitLabels[i].t += dt;
    if (guns.hitLabels[i].t > 1.05) guns.hitLabels.splice(i, 1);
  }
}

function arcPoint(a, b, t) {
  const lift = 14 + Math.hypot(b.x - a.x, b.y - a.y) * 0.22;
  return { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t - Math.sin(t * Math.PI) * lift };
}

export function drawAimingArc(ctx, ship, aim, ready, t) {
  const from = { x: ship.x, y: ship.y };
  const range = Math.round(Math.hypot(aim.x - ship.x, aim.y - ship.y));
  ctx.save();
  ctx.strokeStyle = ready ? 'rgba(255, 211, 117, .92)' : 'rgba(140, 170, 170, .4)';
  ctx.lineWidth = 1.6;
  ctx.setLineDash([6, 7]);
  ctx.lineDashOffset = -t * 22;
  ctx.beginPath();
  for (let i = 0; i <= 22; i++) {
    const p = arcPoint(from, aim, i / 22);
    if (i === 0) ctx.moveTo(p.x, p.y); else ctx.lineTo(p.x, p.y);
  }
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.strokeStyle = ready ? '#ffd275' : '#8caab0';
  ctx.lineWidth = 1.6;
  ctx.beginPath(); ctx.arc(aim.x, aim.y, 12, 0, 7); ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(aim.x - 18, aim.y); ctx.lineTo(aim.x - 5, aim.y);
  ctx.moveTo(aim.x + 5, aim.y); ctx.lineTo(aim.x + 18, aim.y);
  ctx.moveTo(aim.x, aim.y - 18); ctx.lineTo(aim.x, aim.y - 5);
  ctx.moveTo(aim.x, aim.y + 5); ctx.lineTo(aim.x, aim.y + 18);
  ctx.stroke();
  ctx.fillStyle = ready ? 'rgba(255, 211, 117, .75)' : 'rgba(140, 170, 170, .5)';
  ctx.font = '10px Lato, sans-serif';
  ctx.fillText('FALL OF SHOT', aim.x + 20, aim.y - 26);
  ctx.fillStyle = 'rgba(236, 220, 180, .55)';
  ctx.font = '9px Georgia, serif';
  ctx.fillText(`${range}m`, aim.x + 20, aim.y - 13);
  ctx.restore();
}

export function drawShells(ctx, guns, toScreen) {
  ctx.save();
  for (const puff of guns.smoke) {
    const p = toScreen(puff.x, puff.y);
    const age = Math.max(0, puff.t);
    const r = 3 + age * 13;
    ctx.fillStyle = puff.from === 'player'
      ? `rgba(224, 216, 190, ${Math.max(0, 0.34 - age * 0.27)})`
      : `rgba(117, 128, 122, ${Math.max(0, 0.3 - age * 0.24)})`;
    for (let i = 0; i < 3; i++) {
      const a = i * 2.1 + puff.seed;
      ctx.beginPath();
      ctx.arc(p.x + Math.cos(a) * age * 9, p.y + Math.sin(a) * age * 7 - age * 8, r * (0.7 + i * 0.15), 0, 7);
      ctx.fill();
    }
    if (age < 0.15) {
      ctx.fillStyle = `rgba(255, 221, 135, ${1 - age / 0.15})`;
      ctx.beginPath(); ctx.arc(p.x, p.y, 8 - age * 25, 0, 7); ctx.fill();
    }
  }
  for (const shell of guns.shells) {
    const a = toScreen(shell.sx, shell.sy);
    const b = toScreen(shell.tx, shell.ty);
    const color = shell.from === 'player' ? '255, 225, 160' : '255, 139, 105';
    for (let k = 4; k >= 1; k--) {
      const trail = arcPoint(a, b, Math.max(0, shell.t - k * 0.035));
      ctx.fillStyle = `rgba(${color}, ${0.08 + (4 - k) * 0.06})`;
      ctx.beginPath(); ctx.arc(trail.x, trail.y, 1.5 + (4 - k) * 0.55, 0, 7); ctx.fill();
    }
    const p = arcPoint(a, b, Math.min(1, shell.t));
    ctx.fillStyle = `rgb(${color})`;
    ctx.shadowColor = `rgb(${color})`;
    ctx.shadowBlur = 10;
    ctx.beginPath(); ctx.arc(p.x, p.y, shell.from === 'player' ? 4 : 3, 0, 7); ctx.fill();
  }
  ctx.shadowBlur = 0;
  for (const splash of guns.splashes) {
    const p = toScreen(splash.x, splash.y);
    const r = 6 + splash.t * 44;
    ctx.strokeStyle = splash.from === 'player' ? `rgba(255, 216, 142, ${1 - splash.t})` : `rgba(255, 126, 99, ${1 - splash.t})`;
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.ellipse(p.x, p.y, r, r * 0.45, 0, 0, 7); ctx.stroke();
    for (let i = 0; i < 6; i++) {
      const ang = (i / 6) * Math.PI * 2 + splash.t;
      ctx.beginPath();
      ctx.arc(p.x + Math.cos(ang) * r * 0.7, p.y + Math.sin(ang) * r * 0.32, 2.2, 0, 7);
      ctx.fillStyle = ctx.strokeStyle; ctx.fill();
    }
  }
  for (const label of guns.hitLabels) {
    const p = toScreen(label.x, label.y);
    const alpha = Math.max(0, 1 - label.t / 1.05);
    ctx.textAlign = 'center';
    ctx.font = 'bold 13px Georgia, serif';
    ctx.lineWidth = 3;
    ctx.strokeStyle = `rgba(5, 25, 33, ${alpha})`;
    ctx.strokeText(label.text, p.x + 58, p.y + 38 + label.t * 18);
    ctx.fillStyle = label.strike ? `rgba(255, 210, 117, ${alpha})` : `rgba(255, 241, 205, ${alpha})`;
    ctx.fillText(label.text, p.x + 58, p.y + 38 + label.t * 18);
  }
  ctx.textAlign = 'left';
  ctx.restore();
}

// Broadside arcs, shot flight and water impacts. The aim line is a parabola in world
// space, so the player reads where the cannonballs will actually land on the chart.

const TWO_PI = Math.PI * 2;

function arcPoint(shot, t) {
  const x = shot.sx + (shot.tx - shot.sx) * t;
  const y = shot.sy + (shot.ty - shot.sy) * t;
  const lift = shot.height * 4 * t * (1 - t);
  return { x, y: y - lift };
}

export class CannonBattery {
  constructor(seed = 5) {
    this.shots = [];
    this.effects = [];
    this.reload = 0;
    this.aim = { x: 0, y: 0 };
    this.shake = 0;
    this.lastHit = 0;
    this.seed = seed;
  }

  setAim(x, y) {
    this.aim.x = x;
    this.aim.y = y;
  }

  get ready() {
    return this.reload <= 0;
  }

  // A three-gun broadside from the side facing the target, each with its own fall of shot.
  fire(ship, target, shotStock, reloadSeconds, onImpact) {
    if (this.reload > 0 || shotStock.value <= 0 || ship.sinking) return false;
    shotStock.value -= 3;
    this.reload = reloadSeconds;
    const dx = target.x - ship.x;
    const dy = target.y - ship.y;
    const distance = Math.hypot(dx, dy);
    const perpendicular = { x: -Math.sin(ship.heading), y: Math.cos(ship.heading) };
    const dot = perpendicular.x * dx + perpendicular.y * dy;
    const sign = dot >= 0 ? 1 : -1;
    const nx = dx / Math.max(1, distance);
    const ny = dy / Math.max(1, distance);
    const spreadX = -ny;
    const spreadY = nx;
    for (let i = 0; i < 3; i++) {
      const offset = (i - 1) * (11 + distance * 0.014);
      this.shots.push({
        sx: ship.x + perpendicular.x * sign * 15 + nx * 12,
        sy: ship.y + perpendicular.y * sign * 15 + ny * 12,
        tx: target.x + spreadX * offset,
        ty: target.y + spreadY * offset,
        t: -i * 0.075,
        duration: Math.max(0.52, distance / 470),
        height: 38 + distance * 0.12,
        enemy: false,
        onImpact,
      });
    }
    this.effects.push({ type: 'flash', x: ship.x + perpendicular.x * sign * 18, y: ship.y + perpendicular.y * sign * 18, life: 1, radius: 25 });
    this.shake = Math.min(11, this.shake + 6);
    return true;
  }

  rivalFire(rival, target) {
    const distance = Math.hypot(target.x - rival.x, target.y - rival.y);
    for (let i = 0; i < 3; i++) {
      const offset = (i - 1) * 13;
      this.shots.push({
        sx: rival.x,
        sy: rival.y,
        tx: target.x + offset,
        ty: target.y - offset * 0.6,
        t: -i * 0.08,
        duration: Math.max(0.6, distance / 390),
        height: 45 + distance * 0.1,
        enemy: true,
        onImpact: null,
      });
    }
    this.effects.push({ type: 'flash', x: rival.x, y: rival.y, life: 1, radius: 22 });
    this.shake = Math.min(13, this.shake + 7);
  }

  update(dt, rival, player, onPlayerHit) {
    this.reload = Math.max(0, this.reload - dt);
    this.shake = Math.max(0, this.shake - dt * 24);
    if (this.shots.length === 0 && this.effects.length === 0) this.lastHit = Math.max(0, this.lastHit - dt);
    for (const shot of this.shots) {
      shot.t += dt / shot.duration;
      if (shot.t < 1 || shot.resolved) continue;
      shot.resolved = true;
      const point = arcPoint(shot, 1);
      this.effects.push({ type: 'splash', x: point.x, y: point.y, life: 1, radius: 24, enemy: shot.enemy });
      if (shot.enemy) {
        if (Math.hypot(player.x - point.x, player.y - point.y) < 48) onPlayerHit(1);
      } else if (rival && !rival.sinking && Math.hypot(rival.x - point.x, rival.y - point.y) < 48) {
        this.lastHit = 1;
        if (shot.onImpact) shot.onImpact(1);
      }
    }
    this.shots = this.shots.filter((shot) => shot.t <= 1.12);
    for (const effect of this.effects) effect.life -= dt * (effect.type === 'flash' ? 4 : 1.15);
    this.effects = this.effects.filter((effect) => effect.life > 0);
  }

  // The golden aiming arc is always visible on the water, even before firing.
  drawAim(ctx, ship, time, ready, label = 'BROADSIDE READY') {
    const dx = this.aim.x - ship.x;
    const dy = this.aim.y - ship.y;
    const distance = Math.hypot(dx, dy);
    if (distance < 30) return;
    const shot = {
      sx: ship.x + Math.cos(ship.heading) * 10,
      sy: ship.y + Math.sin(ship.heading) * 10,
      tx: this.aim.x,
      ty: this.aim.y,
      height: 38 + distance * 0.12,
    };
    ctx.save();
    ctx.lineWidth = 2;
    ctx.strokeStyle = ready ? 'rgba(242, 204, 126, .88)' : 'rgba(150, 177, 172, .42)';
    ctx.setLineDash([7, 7]);
    ctx.lineDashOffset = -time * 26;
    ctx.shadowColor = 'rgba(216, 170, 86, .8)';
    ctx.shadowBlur = 7;
    ctx.beginPath();
    for (let i = 0; i <= 32; i++) {
      const p = arcPoint(shot, i / 32);
      if (i === 0) ctx.moveTo(p.x, p.y);
      else ctx.lineTo(p.x, p.y);
    }
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.shadowBlur = 0;
    // impact reticle on the water
    const pulse = 1 + Math.sin(time * 5) * 0.08;
    ctx.strokeStyle = ready ? '#f2cc7e' : '#a8c2bb';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(this.aim.x, this.aim.y, 16 * pulse, 0, TWO_PI);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(this.aim.x - 25, this.aim.y);
    ctx.lineTo(this.aim.x - 9, this.aim.y);
    ctx.moveTo(this.aim.x + 9, this.aim.y);
    ctx.lineTo(this.aim.x + 25, this.aim.y);
    ctx.moveTo(this.aim.x, this.aim.y - 25);
    ctx.lineTo(this.aim.x, this.aim.y - 9);
    ctx.moveTo(this.aim.x, this.aim.y + 9);
    ctx.lineTo(this.aim.x, this.aim.y + 25);
    ctx.stroke();
    ctx.font = 'bold 10px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = 'rgba(5, 22, 28, .82)';
    const text = ready ? label : 'GUNS RELOADING';
    const w = ctx.measureText(text).width + 12;
    ctx.fillRect(this.aim.x - w / 2, this.aim.y + 22, w, 16);
    ctx.fillStyle = ready ? '#f2cc7e' : '#b4c9c4';
    ctx.fillText(text, this.aim.x, this.aim.y + 34);
    ctx.restore();
  }

  // The rival telegraphs its own red arc so the swell never steals control unnoticed.
  drawWarning(ctx, rival, player, time) {
    const dx = player.x - rival.x;
    const dy = player.y - rival.y;
    const distance = Math.hypot(dx, dy);
    const shot = { sx: rival.x, sy: rival.y, tx: player.x, ty: player.y, height: 45 + distance * 0.1 };
    ctx.save();
    ctx.strokeStyle = 'rgba(236, 108, 75, .62)';
    ctx.lineWidth = 1.6;
    ctx.setLineDash([3, 10]);
    ctx.lineDashOffset = -time * 18;
    ctx.beginPath();
    for (let i = 0; i <= 26; i++) {
      const p = arcPoint(shot, i / 26);
      if (i === 0) ctx.moveTo(p.x, p.y);
      else ctx.lineTo(p.x, p.y);
    }
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = '#ec6c4b';
    ctx.font = 'bold 10px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText('RIVAL GUNS', rival.x, rival.y - 88);
    ctx.restore();
  }

  drawShots(ctx) {
    ctx.save();
    for (const shot of this.shots) {
      if (shot.t < 0) continue;
      const p = arcPoint(shot, Math.min(shot.t, 1));
      ctx.fillStyle = shot.enemy ? '#f0a084' : '#ffe1a0';
      ctx.shadowColor = ctx.fillStyle;
      ctx.shadowBlur = 12;
      ctx.beginPath();
      ctx.arc(p.x, p.y, 3.4, 0, TWO_PI);
      ctx.fill();
      ctx.shadowBlur = 0;
    }
    for (const effect of this.effects) {
      const radius = effect.radius * (1.6 - effect.life * 0.6);
      ctx.globalAlpha = Math.min(1, effect.life);
      if (effect.type === 'flash') {
        const glow = ctx.createRadialGradient(effect.x, effect.y, 0, effect.x, effect.y, radius);
        glow.addColorStop(0, 'rgba(255, 237, 185, .95)');
        glow.addColorStop(0.45, 'rgba(232, 157, 78, .45)');
        glow.addColorStop(1, 'rgba(80, 56, 39, 0)');
        ctx.fillStyle = glow;
        ctx.beginPath();
        ctx.arc(effect.x, effect.y, radius, 0, TWO_PI);
        ctx.fill();
      } else {
        ctx.strokeStyle = effect.enemy ? 'rgba(238, 163, 137, .8)' : 'rgba(190, 230, 218, .85)';
        ctx.lineWidth = 2;
        for (let ring = 0; ring < 2; ring++) {
          ctx.beginPath();
          ctx.arc(effect.x, effect.y, radius * (0.55 + ring * 0.55), 0, TWO_PI);
          ctx.stroke();
        }
        ctx.fillStyle = 'rgba(228, 244, 231, .5)';
        ctx.beginPath();
        ctx.arc(effect.x, effect.y, 5, 0, TWO_PI);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
    }
    ctx.restore();
  }
}

// Sailing physics and the hand-drawn ship silhouettes. The hull, rig and pennants are
// painted from paths, so the two ships read differently at a glance on a small chart.

import { waterDepth, clampToChart } from './world.js';
import { makeRandom } from './world.js';

const TWO_PI = Math.PI * 2;

function angleDelta(to, from) {
  return Math.atan2(Math.sin(to - from), Math.cos(to - from));
}

export class SailingShip {
  constructor(options = {}) {
    this.x = options.x ?? 0;
    this.y = options.y ?? 0;
    this.heading = options.heading ?? 0;
    this.speed = 0;
    this.trim = options.trim ?? 0.76;
    this.rudder = 0;
    this.hull = options.hull ?? 10;
    this.maxHull = options.hull ?? 10;
    this.name = options.name ?? 'THE WANDFALL';
    this.enemy = Boolean(options.enemy);
    this.sinking = false;
    this.sinkTimer = 0;
    this.wake = [];
    this.wakeClock = 0;
    this.roll = 0;
    this.rng = makeRandom(options.seed ?? 9);
    this.flagPhase = options.seed ?? 0;
  }

  // helm -1..1, Trim is changed by the caller; crew stations set the response.
  update(dt, wind, chart, helm, sailorBonus = 0, massDrag = 0) {
    if (this.sinking) {
      this.sinkTimer += dt;
      this.speed *= Math.max(0, 1 - dt * 1.4);
      this.x += Math.cos(this.heading) * this.speed * dt;
      this.y += Math.sin(this.heading) * this.speed * dt;
      this.roll += dt * 0.35;
      return;
    }
    const responsiveness = 1 + sailorBonus * 0.08;
    this.rudder += (helm - this.rudder) * Math.min(1, dt * 5.5);
    const steer = this.rudder * (0.55 + Math.min(1, this.speed / 5) * 0.65) * (1 - massDrag * 0.35);
    this.heading += steer * dt * 1.22 * responsiveness;
    this.heading = ((this.heading % TWO_PI) + TWO_PI) % TWO_PI;

    const depth = waterDepth(chart, this.x, this.y);
    const shoalDrag = depth === 0 ? 0.42 : depth <= 4 ? 0.74 : 1;
    const drive = wind.drivingForce(this.heading, this.trim) * (1 - massDrag);
    const targetSpeed = Math.max(0, drive * 11.5 - 1.25) * shoalDrag;
    this.speed += (targetSpeed - this.speed) * Math.min(1, dt * (0.7 + responsiveness * 0.12));
    this.speed = Math.max(0, this.speed);
    this.x += Math.cos(this.heading) * this.speed * dt;
    this.y += Math.sin(this.heading) * this.speed * dt;
    const clamped = clampToChart(this.x, this.y);
    this.x = clamped.x;
    this.y = clamped.y;

    this.roll = Math.sin(wind.clock * 1.5 + this.flagPhase) * 0.055 + this.rudder * 0.09;
    this.wakeClock += dt;
    if (this.wakeClock > 0.09 && this.speed > 0.7) {
      this.wakeClock = 0;
      this.wake.push({ x: this.x - Math.cos(this.heading) * 42, y: this.y - Math.sin(this.heading) * 42, life: 1 });
      if (this.wake.length > 55) this.wake.shift();
    }
    for (const puff of this.wake) puff.life -= dt * 0.45;
    this.wake = this.wake.filter((puff) => puff.life > 0);
  }

  damage(amount) {
    if (this.sinking) return;
    this.hull = Math.max(0, this.hull - amount);
    if (this.hull === 0) {
      this.sinking = true;
      this.sinkTimer = 0;
    }
  }

  // World-space painting. The camera transform is already set by render.js.
  draw(ctx, time, options = {}) {
    this.drawWake(ctx);
    const fade = this.sinking ? Math.max(0.18, 1 - this.sinkTimer * 0.18) : 1;
    ctx.save();
    ctx.translate(this.x, this.y);
    ctx.rotate(this.heading);
    const hullScale = this.enemy ? 1.34 : 1.58;
    ctx.scale(hullScale, (1 - Math.abs(this.roll) * 0.9 + Math.min(0, this.roll) * 0.3) * hullScale);
    ctx.globalAlpha = fade;

    // hull shadow and planked deck
    ctx.fillStyle = 'rgba(1, 10, 14, 0.55)';
    ctx.beginPath();
    ctx.ellipse(2, 5, 39, 17, 0, 0, TWO_PI);
    ctx.fill();
    const hull = this.enemy ? '#4c251f' : '#52331f';
    const deck = this.enemy ? '#8a4a37' : '#a3784b';
    const trim = this.enemy ? '#d17858' : '#e2b96f';
    ctx.beginPath();
    ctx.moveTo(37, 0);
    ctx.bezierCurveTo(24, -12, 0, -16, -29, -11);
    ctx.quadraticCurveTo(-37, -5, -34, 0);
    ctx.quadraticCurveTo(-37, 5, -29, 11);
    ctx.bezierCurveTo(0, 16, 24, 12, 37, 0);
    ctx.closePath();
    ctx.fillStyle = hull;
    ctx.fill();
    ctx.lineWidth = 2.2;
    ctx.strokeStyle = trim;
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(30, 0);
    ctx.bezierCurveTo(14, -9, -10, -11, -28, -7);
    ctx.quadraticCurveTo(-32, 0, -28, 7);
    ctx.bezierCurveTo(-10, 11, 14, 9, 30, 0);
    ctx.closePath();
    ctx.fillStyle = deck;
    ctx.fill();
    ctx.strokeStyle = 'rgba(20, 12, 8, 0.6)';
    ctx.lineWidth = 0.9;
    for (let i = -2; i <= 2; i++) {
      ctx.beginPath();
      ctx.moveTo(-24, i * 2.6);
      ctx.lineTo(26, i * 2.1);
      ctx.stroke();
    }
    // gun ports on either side
    ctx.fillStyle = this.enemy ? '#f0a17f' : '#f2d79b';
    for (let i = 0; i < 3; i++) {
      ctx.fillRect(-13 + i * 12, -10, 4, 3);
      ctx.fillRect(-13 + i * 12, 7, 4, 3);
    }
    // stern lantern
    ctx.fillStyle = '#ffe8ab';
    ctx.shadowColor = '#ffd678';
    ctx.shadowBlur = 9;
    ctx.beginPath();
    ctx.arc(-29, 0, 2.4, 0, TWO_PI);
    ctx.fill();
    ctx.shadowBlur = 0;

    this.drawRig(ctx, time);
    ctx.restore();
    if (options.label !== false) this.drawLabel(ctx);
  }

  drawRig(ctx, time) {
    const canvas = this.enemy ? '#c78b79' : '#f6e7c2';
    const canvasShade = this.enemy ? '#8c5347' : '#d8c191';
    const belly = 10 + this.trim * 11;
    const flutter = Math.sin(time * 3.2 + this.flagPhase) * 1.4;
    ctx.save();
    ctx.translate(1, 0);
    // Broad port-side mainsail, with its belly curved to leeward.
    ctx.beginPath();
    ctx.moveTo(3, -4);
    ctx.bezierCurveTo(-15, -belly - 9, -33, -belly - flutter, -40, -3);
    ctx.quadraticCurveTo(-24, 9, 3, 7);
    ctx.closePath();
    ctx.fillStyle = canvasShade;
    ctx.fill();
    ctx.strokeStyle = 'rgba(58, 37, 24, .75)';
    ctx.lineWidth = 1;
    ctx.stroke();
    // The lit starboard mainsail is the sail a viewer reads first.
    ctx.beginPath();
    ctx.moveTo(3, -4);
    ctx.bezierCurveTo(16, -belly - 11 - flutter, 34, -belly, 40, -2);
    ctx.quadraticCurveTo(25, 9, 3, 7);
    ctx.closePath();
    ctx.fillStyle = canvas;
    ctx.fill();
    ctx.strokeStyle = this.enemy ? 'rgba(255, 204, 181, .8)' : 'rgba(255, 248, 220, .95)';
    ctx.lineWidth = 1.1;
    ctx.stroke();
    // Gold seam and fore triangular sail.
    ctx.strokeStyle = this.enemy ? 'rgba(94, 43, 34, .5)' : 'rgba(180, 133, 62, .85)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(-35, -belly * 0.7);
    ctx.quadraticCurveTo(-16, -belly * 0.74, 2, -3);
    ctx.moveTo(35, -belly * 0.7);
    ctx.quadraticCurveTo(17, -belly * 0.76, 3, -3);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(25, -4);
    ctx.quadraticCurveTo(33, -belly * 0.78 - flutter, 41, -4);
    ctx.quadraticCurveTo(36, 8, 25, 7);
    ctx.closePath();
    ctx.fillStyle = canvas;
    ctx.fill();
    ctx.strokeStyle = 'rgba(62, 40, 25, .8)';
    ctx.stroke();
    // Mast, yards and rigging.
    ctx.strokeStyle = 'rgba(60, 39, 24, .9)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(2, -belly - 11);
    ctx.lineTo(2, 12);
    ctx.moveTo(26, -belly * 0.8);
    ctx.lineTo(26, 9);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(245, 227, 188, .45)';
    ctx.lineWidth = 0.7;
    ctx.beginPath();
    ctx.moveTo(-38, -3);
    ctx.lineTo(2, -belly - 11);
    ctx.lineTo(40, -2);
    ctx.moveTo(41, -4);
    ctx.lineTo(34, 10);
    ctx.stroke();
    ctx.restore();
    // Pennant streams astern.
    ctx.fillStyle = this.enemy ? '#c85e42' : '#d8aa56';
    ctx.beginPath();
    ctx.moveTo(-27, -1);
    ctx.quadraticCurveTo(-36, -5 + flutter, -43 - Math.sin(time * 4) * 2, -2);
    ctx.lineTo(-35, 2);
    ctx.closePath();
    ctx.fill();
  }

  drawWake(ctx) {
    if (!this.wake.length) return;
    ctx.save();
    ctx.strokeStyle = this.enemy ? 'rgba(236, 189, 174, .42)' : 'rgba(176, 226, 216, .52)';
    ctx.lineWidth = 1.4;
    for (const puff of this.wake) {
      ctx.globalAlpha = puff.life * 0.7;
      ctx.beginPath();
      ctx.arc(puff.x, puff.y, 7 + (1 - puff.life) * 24, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.restore();
  }

  drawLabel(ctx) {
    ctx.save();
    ctx.translate(this.x, this.y - 66);
    ctx.font = 'bold 11px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = 'rgba(3, 15, 20, .82)';
    const width = Math.max(118, ctx.measureText(this.name).width + 20);
    ctx.fillRect(-width / 2, -14, width, 19);
    ctx.strokeStyle = this.enemy ? 'rgba(212, 108, 76, .8)' : 'rgba(216, 170, 86, .7)';
    ctx.lineWidth = 1;
    ctx.strokeRect(-width / 2, -14, width, 19);
    ctx.fillStyle = this.enemy ? '#f0b69c' : '#f0e2bc';
    ctx.fillText(this.name, 0, 0);
    const barWidth = width - 14;
    ctx.fillStyle = 'rgba(0,0,0,.65)';
    ctx.fillRect(-barWidth / 2, 8, barWidth, 4);
    ctx.fillStyle = this.enemy ? '#d46c4c' : '#8fd3c8';
    ctx.fillRect(-barWidth / 2, 8, barWidth * Math.max(0, this.hull / this.maxHull), 4);
    ctx.restore();
  }

  // Used by the rival AI: a target course and Throttle that ignores input.
  steerToward(targetX, targetY, dt, speedTarget = 4.4) {
    const bearing = Math.atan2(targetY - this.y, targetX - this.x);
    const error = angleDelta(bearing, this.heading);
    this.rudder += (Math.max(-1, Math.min(1, error * 1.8)) - this.rudder) * Math.min(1, dt * 3);
    this.heading += this.rudder * dt * 1.05;
    this.speed += (speedTarget - this.speed) * Math.min(1, dt * 0.6);
    this.x += Math.cos(this.heading) * this.speed * dt;
    this.y += Math.sin(this.heading) * this.speed * dt;
    const clamped = clampToChart(this.x, this.y);
    this.x = clamped.x;
    this.y = clamped.y;
  }
}

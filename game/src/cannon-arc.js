// The broadside arc drawn on the water, and the ball that travels it.

export function arcReach(powder, gunsCrew) {
  return 260 + powder * 24 + gunsCrew * 20;
}

export function reloadSeconds(gunsCrew) {
  return Math.max(0.48, 3.1 - gunsCrew * 0.42);
}

export function shotWeight(gunsCrew, powder) {
  return 12 + gunsCrew * 3.5 + powder * 1.6;
}

export function createCannonArc() {
  return {
    aimX: 1240,
    aimY: 1480,
    reload: 0,
    balls: [],
    splashes: [],
    marks: [],
  };
}

export function muzzleOf(ship, aimX, aimY) {
  const aimBearing = Math.atan2(aimX - ship.x, aimY - ship.y);
  const side = Math.sin(wrapSigned(aimBearing - ship.heading)) >= 0 ? 1 : -1;
  const right = ship.heading + side * (Math.PI / 2);
  return {
    x: ship.x + Math.sin(right) * 22,
    y: ship.y + Math.cos(right) * 22,
    side,
  };
}

export function clampAim(ship, aimX, aimY, reach) {
  const dx = aimX - ship.x;
  const dy = aimY - ship.y;
  const dist = Math.hypot(dx, dy) || 1;
  const use = Math.max(70, Math.min(dist, reach));
  return {
    x: ship.x + (dx / dist) * use,
    y: ship.y + (dy / dist) * use,
    dist: use,
  };
}

export function cannonArcPoints(fromX, fromY, toX, toY, bow) {
  const dx = toX - fromX;
  const dy = toY - fromY;
  const len = Math.hypot(dx, dy) || 1;
  const cx = (fromX + toX) / 2 + (-dy / len) * bow;
  const cy = (fromY + toY) / 2 + (dx / len) * bow;
  const pts = [];
  for (let i = 0; i <= 26; i++) {
    const t = i / 26;
    const u = 1 - t;
    pts.push({
      x: u * u * fromX + 2 * u * t * cx + t * t * toX,
      y: u * u * fromY + 2 * u * t * cy + t * t * toY,
    });
  }
  return pts;
}

export function aimArc(ship, cannon, reach) {
  const aim = clampAim(ship, cannon.aimX, cannon.aimY, reach);
  const muzzle = muzzleOf(ship, aim.x, aim.y);
  const bow = muzzle.side * (120 + aim.dist * 0.18);
  return { aim, points: cannonArcPoints(muzzle.x, muzzle.y, aim.x, aim.y, bow) };
}

export function fireCannon(cannon, ship, cargo, crew) {
  if (cannon.reload > 0) return null;
  const reach = arcReach(cargo.powder, crew.guns);
  const arc = aimArc(ship, cannon, reach);
  const ball = {
    points: arc.points,
    t: 0,
    damage: shotWeight(crew.guns, cargo.powder),
    fromPlayer: true,
  };
  cannon.balls.push(ball);
  cannon.reload = reloadSeconds(crew.guns);
  return ball;
}

export function fireAt(cannon, from, to, damage) {
  const points = cannonArcPoints(from.x, from.y, to.x, to.y, 34);
  cannon.balls.push({ points, t: 0, damage, fromPlayer: false });
}

export function stepCannon(cannon, dt, enemy, player) {
  cannon.reload = Math.max(0, cannon.reload - dt);
  const hits = [];
  const flying = [];
  for (const ball of cannon.balls) {
    ball.t += dt / 0.7;
    if (ball.t < 1) {
      flying.push(ball);
      continue;
    }
    const end = ball.points[ball.points.length - 1];
    cannon.splashes.push({ x: end.x, y: end.y, life: 0.9 });
    const target = ball.fromPlayer ? enemy : player;
    const d = Math.hypot(target.x - end.x, target.y - end.y);
    if (d < 52) {
      const amount = ball.damage * (0.62 + 0.38 * (1 - d / 52));
      target.hull -= amount;
      if (target.hitStun !== undefined) target.hitStun = 1.4;
      hits.push({ x: target.x, y: target.y, amount, playerShot: ball.fromPlayer });
      cannon.marks.push({
        x: target.x,
        y: target.y,
        text: `-${Math.round(amount)}`,
        life: 1.15,
      });
    }
  }
  cannon.balls = flying;
  for (const splash of cannon.splashes) splash.life -= dt;
  cannon.splashes = cannon.splashes.filter((splash) => splash.life > 0);
  for (const mark of cannon.marks) mark.life -= dt;
  cannon.marks = cannon.marks.filter((mark) => mark.life > 0);
  return hits;
}

export function ballPosition(ball) {
  const n = ball.points.length - 1;
  const f = Math.max(0, Math.min(1, ball.t)) * n;
  const i = Math.min(n - 1, Math.floor(f));
  const u = f - i;
  const a = ball.points[i];
  const b = ball.points[i + 1];
  return { x: a.x + (b.x - a.x) * u, y: a.y + (b.y - a.y) * u };
}

function wrapSigned(rad) {
  let a = rad;
  while (a > Math.PI) a -= Math.PI * 2;
  while (a < -Math.PI) a += Math.PI * 2;
  return a;
}

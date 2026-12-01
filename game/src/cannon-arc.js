// Cannon arc drawn on the water: a curve on the surface, not a lob through the sky.

export function cannonArcOnWater(from, aim, range) {
  const dx = aim.x - from.x;
  const dy = aim.y - from.y;
  const len = Math.hypot(dx, dy) || 1;
  const reach = Math.min(len, range);
  const ux = dx / len;
  const uy = dy / len;
  const px = -uy;
  const py = ux;
  const points = [];
  const steps = 26;
  for (let i = 0; i <= steps; i += 1) {
    const t = i / steps;
    const along = reach * t;
    const bulge = Math.sin(t * Math.PI) * reach * 0.2;
    points.push({
      x: from.x + ux * along + px * bulge,
      y: from.y + uy * along + py * bulge,
      t,
    });
  }
  return points;
}

export function gunPort(ship) {
  const beam = 0.5;
  return {
    x: ship.x + Math.cos(ship.heading) * 10,
    y: ship.y - Math.sin(ship.heading) * 10,
  };
}

export function fireBroadside(voyage, range) {
  if (voyage.reload > 0 || voyage.docked) return false;
  const from = gunPort(voyage);
  const arc = cannonArcOnWater(from, voyage.aim, range);
  const end = arc[arc.length - 1];
  voyage.shots.push({ t: 0, age: 0 });
  voyage.splashes.push({ x: end.x, y: end.y, age: -0.55, life: 1.45, heavy: true });
  voyage.reload = 1;
  voyage.kick = 7;
  voyage._arcEnd = end;
  return true;
}

export function shotDamage(guns) {
  return 10 + guns * 1.35;
}

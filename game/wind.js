// Wind: a slowly veering forecast that rewards trimming the canvas and reading the compass.
export function clamp(value, low, high) { return Math.max(low, Math.min(high, value)); }

export function shortestAngle(target, current) {
  let delta = target - current;
  while (delta > Math.PI) delta -= Math.PI * 2;
  while (delta < -Math.PI) delta += Math.PI * 2;
  return delta;
}

export function compassPoint(angle) {
  const names = ['E', 'SE', 'S', 'SW', 'W', 'NW', 'N', 'NE'];
  return names[(Math.round(angle / (Math.PI / 4)) + 8) % 8];
}

export function createWind() {
  return { dir: -Math.PI / 4, speed: 12, targetDir: -Math.PI / 4, targetSpeed: 12, changeIn: 7 };
}

export function advanceWind(wind, dt) {
  wind.changeIn -= dt;
  if (wind.changeIn <= 0) {
    wind.changeIn = 6 + Math.random() * 5;
    wind.targetDir = wind.dir + (Math.random() - .5) * 1.5;
    wind.targetSpeed = clamp(wind.speed + (Math.random() - .4) * 5, 6, 18);
  }
  wind.dir += shortestAngle(wind.targetDir, wind.dir) * Math.min(1, dt * .28);
  wind.speed += (wind.targetSpeed - wind.speed) * Math.min(1, dt * .32);
}

export function describeWindPoint(wind, heading, quality) {
  if (quality < .42) return 'Close-hauled · slow';
  if (quality < .7) return 'Beam reach · brisk';
  return 'Running free · fast';
}

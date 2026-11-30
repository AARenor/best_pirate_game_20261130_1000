// The wind is the hero of the sailing model: it veers, gusts and decides both speed and trim.
export function createWind() {
  return { dir: 0.55, speed: 8, drift: 0.035, gust: 0, timer: 0, veer: 1 };
}

export function advanceWind(wind, dt, elapsed) {
  wind.timer -= dt;
  wind.veer = Math.sin(elapsed * 0.19) * 0.6 + Math.sin(elapsed * 0.073 + 1.4) * 0.4;
  wind.dir += wind.veer * wind.drift * dt;
  if (wind.timer <= 0) {
    wind.timer = 5 + Math.random() * 5;
    wind.gust = 0.6 + Math.random() * 2.4;
    wind.speed = 6.5 + Math.random() * 3.5;
  }
  wind.gust *= Math.max(0, 1 - dt * 0.5);
  if (wind.dir > Math.PI * 2) wind.dir -= Math.PI * 2;
  if (wind.dir < 0) wind.dir += Math.PI * 2;
}

export function angleDifference(a, b) {
  let d = a - b;
  while (d > Math.PI) d -= Math.PI * 2;
  while (d < -Math.PI) d += Math.PI * 2;
  return d;
}

// The closer the wind is astern, the more drive; a close-hauled bow gives little.
export function windDrive(wind, heading, trim) {
  const off = Math.abs(angleDifference(wind.dir, heading));
  const point = 1 - off / Math.PI;
  const drive = 0.22 + 0.78 * point * point;
  const bestTrim = Math.min(1, 0.35 + point * 0.72);
  const trimFit = 1 - Math.min(0.55, Math.abs(trim - bestTrim) * 0.85);
  return { drive, bestTrim, trimFit, off };
}

export function pointName(dir) {
  const names = ['EAST', 'SOUTH-EAST', 'SOUTH', 'SOUTH-WEST', 'WEST', 'NORTH-WEST', 'NORTH', 'NORTH-EAST'];
  const i = Math.round(((dir % (Math.PI * 2)) / (Math.PI * 2)) * 8) % 8;
  return names[i];
}

export function shortPoint(dir) {
  return pointName(dir).split('-').map((part) => part[0]).join('-');
}

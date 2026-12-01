// Bearings, yards, and the chart projection. 0° is east, 90° is north.

export const VIEW_W = 1280;
export const VIEW_H = 720;
export const YARDS_PER_NM = 2000;

export function wrapAngle(deg) {
  let d = deg % 360;
  if (d < 0) d += 360;
  return d;
}

export function angleDiff(a, b) {
  return wrapAngle(a - b + 180) - 180;
}

export function compassName(deg) {
  const names = ['E', 'ENE', 'NE', 'NNE', 'N', 'NNW', 'NW', 'WNW', 'W', 'WSW', 'SW', 'SSW', 'S', 'SSE', 'SE', 'ESE'];
  const index = Math.round(wrapAngle(deg) / 22.5) % 16;
  return names[index];
}

export function bearingTo(ax, ay, bx, by) {
  return wrapAngle(Math.atan2(by - ay, bx - ax) * 180 / Math.PI);
}

export function yardsBetween(ax, ay, bx, by) {
  const dx = bx - ax;
  const dy = by - ay;
  return Math.hypot(dx, dy);
}

const PX = 1.05;
const PY = 0.55;
const ORIGIN_X = 360;
const ORIGIN_Y = 478;


export function projectWorld(x, y, camX, camY) {
  const dx = x - camX;
  const dy = y - camY;
  const sx = ORIGIN_X + dx * PX;
  const sy = ORIGIN_Y - dy * PY;
  let scale = 1;
  if (sy < 200) scale = 0.34;
  else if (sy < 270) scale = 0.5;
  else if (sy < 350) scale = 0.72;
  return { sx, sy, scale };
}

export function unproject(sx, sy, camX, camY) {
  const dx = (sx - ORIGIN_X) / PX;
  const dy = (ORIGIN_Y - sy) / PY;
  return { x: camX + dx, y: camY + dy };
}

export function formatNm(yards) {
  const nm = yards / YARDS_PER_NM;
  if (nm >= 10) return `${Math.round(nm)} nm`;
  return `${nm.toFixed(1)} nm`;
}

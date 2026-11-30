// Wind across the Reach: it drifts with time and turns by region, so a heading that is a reach in one quarter is irons in another.

export function createWindField() {
  return { time: 0.2 };
}

export function advanceWind(field, dt) {
  field.time += dt;
}

export function windAt(field, x, y) {
  const regional = Math.sin(x * 0.0031) * 0.55 + Math.cos(y * 0.0026) * 0.7;
  const drift = Math.sin(field.time * 0.07) * 0.42;
  const from = wrap(Math.PI * 1.5 + regional + drift);
  const knots = 11 + Math.sin(y * 0.004 + field.time * 0.15) * 3 + Math.cos(x * 0.002) * 1.5;
  return { from, knots };
}

export function pointOfSail(heading, windFrom) {
  const windTo = windFrom + Math.PI;
  const rel = wrapSigned(windTo - heading);
  const off = Math.abs(rel);
  if (off > 2.55) return { name: 'IN IRONS', efficiency: 0.07, relative: rel, off };
  if (off > 2.05) return { name: 'CLOSE-HAULED', efficiency: 0.52, relative: rel, off };
  if (off > 1.15) return { name: 'BEAM REACH', efficiency: 1, relative: rel, off };
  if (off > 0.5) return { name: 'BROAD REACH', efficiency: 0.84, relative: rel, off };
  return { name: 'RUNNING', efficiency: 0.7, relative: rel, off };
}

export function compassFrom(rad) {
  const names = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];
  const a = wrap(rad);
  const i = Math.round(a / (Math.PI / 4)) % 8;
  return names[i];
}

function wrap(rad) {
  const t = rad % (Math.PI * 2);
  return t < 0 ? t + Math.PI * 2 : t;
}

function wrapSigned(rad) {
  let a = rad;
  while (a > Math.PI) a -= Math.PI * 2;
  while (a < -Math.PI) a += Math.PI * 2;
  return a;
}

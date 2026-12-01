// Charted sea: projection, named places, depth soundings. The chart is the water.

export const HORIZON = 208;
export const PROJ_K = 27480;
export const FOCAL = 500;
export const CAM_BACK = 78;
export const CX = 640;

export const places = [
  { id: 'soot', name: 'SOOT QUAY', x: 150, y: 455, dock: true, r: 46, lantern: '#e6a31e' },
  { id: 'glass', name: 'GLASS CAY', x: 920, y: 520, dock: true, r: 40, lantern: '#7ec8c3' },
  { id: 'amber', name: 'AMBER SHOAL', x: 430, y: 120, dock: false, r: 30, lantern: '#e24b38' },
  { id: 'wick', name: 'WICK BAR', x: 900, y: 820, dock: true, r: 38, lantern: '#f0c14a' },
];

export function cameraOf(ship) {
  return {
    x: ship.x - Math.sin(ship.heading) * CAM_BACK,
    y: ship.y - Math.cos(ship.heading) * CAM_BACK,
    heading: ship.heading,
  };
}

export function projectToChart(wx, wy, cam) {
  const dx = wx - cam.x;
  const dy = wy - cam.y;
  const fx = Math.sin(cam.heading);
  const fy = Math.cos(cam.heading);
  const rx = Math.cos(cam.heading);
  const ry = -Math.sin(cam.heading);
  const fwd = dx * fx + dy * fy;
  const right = dx * rx + dy * ry;
  if (fwd < 8) return null;
  return {
    sx: CX + (right * FOCAL) / fwd,
    sy: HORIZON + PROJ_K / fwd,
    fwd,
    right,
  };
}

export function unprojectFromChart(sx, sy, cam) {
  if (sy <= HORIZON + 10) return null;
  const fwd = PROJ_K / (sy - HORIZON);
  const right = ((sx - CX) * fwd) / FOCAL;
  const fx = Math.sin(cam.heading);
  const fy = Math.cos(cam.heading);
  const rx = Math.cos(cam.heading);
  const ry = -Math.sin(cam.heading);
  return {
    x: cam.x + fx * fwd + rx * right,
    y: cam.y + fy * fwd + ry * right,
  };
}

export function depthSounding(x, y) {
  let fathoms = 16;
  for (const place of places) {
    const dist = Math.hypot(x - place.x, y - place.y);
    fathoms = Math.min(fathoms, 2 + dist / 38);
  }
  return Math.max(2, Math.round(fathoms));
}

export function chartedSeaMarks(cam) {
  const marks = [];
  const step = 100;
  const minX = cam.x - 700;
  const maxX = cam.x + 700;
  const minY = cam.y - 200;
  const maxY = cam.y + 900;
  for (let x = Math.floor(minX / step) * step; x <= maxX; x += step) {
    for (let y = Math.floor(minY / step) * step; y <= maxY; y += step) {
      const p = projectToChart(x, y, cam);
      if (!p || p.sy < HORIZON + 16 || p.sy > 760 || p.sx < 250 || p.sx > 1040) continue;
      marks.push({ sx: p.sx, sy: p.sy, fathoms: depthSounding(x, y) });
    }
  }
  return marks;
}

export function nearestQuay(x, y) {
  let best = null;
  let bestD = 78;
  for (const place of places) {
    if (!place.dock) continue;
    const d = Math.hypot(x - place.x, y - place.y);
    if (d < bestD) {
      best = place;
      bestD = d;
    }
  }
  return best;
}

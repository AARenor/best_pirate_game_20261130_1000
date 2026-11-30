// The chart itself: deterministic islands, shoals, soundings and place names.
// Nothing here is fetched; every feature is generated from one integer seed.

export const CHART_WIDTH = 3200;
export const CHART_HEIGHT = 2400;

export function makeRandom(seed) {
  let a = seed >>> 0;
  return function random() {
    a += 0x6d2b79f5;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// An island is a lumpy polygon plus concentric sand and reef rings.
function makeIsland(rng, x, y, radius, name, port) {
  const vertices = [];
  const count = 15;
  for (let i = 0; i < count; i++) {
    const angle = (i / count) * Math.PI * 2;
    const wobble = 0.77 + rng() * 0.46;
    vertices.push({ angle, radius: radius * wobble });
  }
  return { x, y, radius, name, port, vertices, shade: rng(), labelAngle: -Math.PI / 2 };
}

export function createChart(seed = 42) {
  const rng = makeRandom(seed);
  const islands = [
    makeIsland(rng, 860, 1040, 92, 'BRASS QUAY', true),
    makeIsland(rng, 1760, 690, 76, "GULL'S TOOTH", false),
    makeIsland(rng, 2160, 1590, 88, 'LANTERN CAY', false),
    makeIsland(rng, 560, 1960, 62, 'THE SPINDLE', false),
    makeIsland(rng, 2760, 460, 70, 'OLD MAN OF THE REEF', false),
  ];
  const shoals = [];
  for (let i = 0; i < 22; i++) {
    const x = 200 + rng() * (CHART_WIDTH - 400);
    const y = 180 + rng() * (CHART_HEIGHT - 360);
    if (islands.some((island) => Math.hypot(island.x - x, island.y - y) < island.radius * 2.3)) continue;
    shoals.push({ x, y, rx: 26 + rng() * 48, ry: 14 + rng() * 26, rotation: rng() * Math.PI });
  }
  const soundings = [];
  for (let i = 0; i < 150; i++) {
    soundings.push({
      x: rng() * CHART_WIDTH,
      y: rng() * CHART_HEIGHT,
      depth: 3 + Math.floor(rng() * 17),
    });
  }
  const labels = [
    { x: 1330, y: 1490, text: 'THE GILDED TIDE', size: 24, angle: -0.22 },
    { x: 2460, y: 1120, text: 'THE ROLLING BLUE', size: 17, angle: 0.18 },
    { x: 420, y: 620, text: 'Soundings in fathoms', size: 12, angle: 0 },
  ];
  return { islands, shoals, soundings, labels, width: CHART_WIDTH, height: CHART_HEIGHT };
}

export function waterDepth(chart, x, y) {
  let depth = 12;
  for (const island of chart.islands) {
    const d = Math.hypot(x - island.x, y - island.y);
    if (d < island.radius * 0.92) return 0;
    if (d < island.radius * 1.9) depth = Math.min(depth, 3);
  }
  for (const shoal of chart.shoals) {
    const dx = x - shoal.x;
    const dy = y - shoal.y;
    const d = Math.hypot(dx / shoal.rx, dy / shoal.ry);
    if (d < 1) depth = Math.min(depth, 4);
  }
  return depth;
}

export function nearestPort(chart, x, y) {
  let best = null;
  let bestDistance = Infinity;
  for (const island of chart.islands) {
    if (!island.port) continue;
    const distance = Math.hypot(x - island.x, y - island.y);
    if (distance < bestDistance) {
      bestDistance = distance;
      best = island;
    }
  }
  return { island: best, distance: bestDistance };
}

export function clampToChart(x, y) {
  return {
    x: Math.max(40, Math.min(CHART_WIDTH - 40, x)),
    y: Math.max(40, Math.min(CHART_HEIGHT - 40, y)),
  };
}

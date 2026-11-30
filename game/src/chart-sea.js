// The Copper Reach chart: four islands in four directions, a rose, and the quay test.

export function createChartSea() {
  return {
    width: 2200,
    height: 1680,
    rose: { x: 860, y: 860 },
    islands: [
      { id: 'caldera', name: 'PORT CALDERA', x: 980, y: 340, buys: ['salt', 'copper'], sells: ['powder', 'timber'] },
      { id: 'cinder', name: 'CINDER CAY', x: 1320, y: 1180, buys: ['salt'], sells: ['timber'] },
      { id: 'ledger', name: 'LEDGER ISLE', x: 1420, y: 700, buys: ['salt'], sells: ['copper'] },
      { id: 'reed', name: 'REED BAR', x: 640, y: 960, buys: ['copper'], sells: ['powder'] },
    ],
    soundings: [
      { x: 1100, y: 760, n: 8 },
      { x: 1240, y: 900, n: 12 },
      { x: 900, y: 640, n: 4 },
      { x: 1400, y: 700, n: 15 },
      { x: 1180, y: 1080, n: 20 },
      { x: 780, y: 820, n: 6 },
    ],
  };
}

export function quayAt(sea, x, y) {
  let best = null;
  let bestD = 118;
  for (const island of sea.islands) {
    const d = Math.hypot(island.x - x, island.y - y);
    if (d < bestD) {
      best = island;
      bestD = d;
    }
  }
  return best;
}

export function clampToChart(sea, x, y) {
  return {
    x: x < 80 ? 80 : x > sea.width - 80 ? sea.width - 80 : x,
    y: y < 80 ? 80 : y > sea.height - 80 ? sea.height - 80 : y,
  };
}

// Wind and point of sail. Heading 0 is north, clockwise. windFrom is where the wind comes from.

export function angleBetween(a, b) {
  let d = a - b;
  while (d > Math.PI) d -= Math.PI * 2;
  while (d < -Math.PI) d += Math.PI * 2;
  return d;
}

export function pointOfSail(heading, windFrom) {
  const into = Math.abs(angleBetween(heading, windFrom)) * 180 / Math.PI;
  if (into < 28) return { name: 'IN IRONS', factor: 0.14, into };
  if (into < 52) return { name: 'CLOSE-HAULED', factor: 0.52, into };
  if (into < 112) return { name: 'BEAM REACH', factor: 1, into };
  if (into < 152) return { name: 'BROAD REACH', factor: 0.8, into };
  return { name: 'RUNNING', factor: 0.66, into };
}

export function windChangesSpeed(windKn, pointFactor, sail, handsSails, tons) {
  const sailDrive = 0.38 + 0.62 * sail;
  const crew = 0.74 + 0.26 * Math.min(1, handsSails / 12);
  const weight = Math.min(0.42, tons * 0.012);
  const kn = windKn * 0.7 * sailDrive * pointFactor * crew * (1 - weight);
  return { kn, sailDrive, crew, weight };
}

export function windName(windFrom) {
  const deg = ((windFrom * 180 / Math.PI) % 360 + 360) % 360;
  const names = ['N', 'NNE', 'NE', 'ENE', 'E', 'ESE', 'SE', 'SSE', 'S', 'SSW', 'SW', 'WSW', 'W', 'WNW', 'NW', 'NNW'];
  return names[Math.round(deg / 22.5) % 16];
}

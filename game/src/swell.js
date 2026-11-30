// Swell is a lift on the hull drawing. It is never added to heading or speed.

export function createSwell() {
  return { phase: 0.6 };
}

export function stepSwell(swell, dt) {
  swell.phase += dt;
}

export function swellVisualOffset(swell) {
  return Math.sin(swell.phase * 1.15) * 5;
}

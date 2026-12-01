// Swell lifts the hull on the screen. It does not touch heading.

export function swellLiftsHull(time) {
  const bob = Math.sin(time * 1.35) * 5 + Math.sin(time * 0.47) * 2;
  const heel = Math.sin(time * 0.62) * 0.03;
  return { bob, heel };
}

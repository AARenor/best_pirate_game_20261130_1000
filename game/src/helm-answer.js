// The rudder answers at once. Swell never writes heading.

export function helmAnswersAtOnce(heading, helm, knots, dt) {
  const bite = 1.05 + 0.45 * (1 - Math.min(1, knots / 9));
  return heading + helm * bite * dt;
}

export function sailSheet(sail, trim, dt) {
  return Math.max(0.12, Math.min(1, sail + trim * dt * 0.55));
}

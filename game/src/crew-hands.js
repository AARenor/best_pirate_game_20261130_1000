// Hands on sails buy knots. Hands on guns shorten reload and stretch the arc.

export function assignCrewHands(hands, station) {
  const next = { sails: hands.sails, guns: hands.guns, pumps: hands.pumps };
  const donors = ['sails', 'guns', 'pumps'].filter((name) => name !== station);
  donors.sort((a, b) => next[b] - next[a]);
  const donor = donors[0];
  if (next[donor] <= 1 || next[station] >= 16) return hands;
  next[station] += 1;
  next[donor] -= 1;
  return next;
}

export function reloadSeconds(guns) {
  return Math.max(0.72, 3.15 - guns * 0.2);
}

export function arcYards(guns, powder) {
  return Math.round(150 + guns * 12 + powder * 8);
}

export function crewTradesAgainstGuns(speedNow, guns, sails) {
  const moved = Math.min(6, Math.max(0, sails - 4));
  return {
    gunsIfShifted: guns + moved,
    sailsIfShifted: sails - moved,
    reloadNow: reloadSeconds(guns),
    reloadIfShifted: reloadSeconds(guns + moved),
  };
}

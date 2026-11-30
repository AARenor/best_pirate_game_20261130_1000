// Nine hands. A hand on the guns is a hand off the sails.

export function createCrewRoster() {
  return { sails: 4, guns: 3, repair: 2, total: 9 };
}

export function shiftCrew(roster, station, dir) {
  const names = ['sails', 'guns', 'repair'];
  if (dir > 0) {
    const donors = names.filter((n) => n !== station && roster[n] > 0);
    if (donors.length === 0) return;
    donors.sort((a, b) => roster[b] - roster[a]);
    roster[donors[0]] -= 1;
    roster[station] += 1;
    return;
  }
  if (roster[station] <= 0) return;
  const receivers = names.filter((n) => n !== station);
  receivers.sort((a, b) => roster[a] - roster[b]);
  roster[station] -= 1;
  roster[receivers[0]] += 1;
}

export function sailCrewFactor(sails) {
  return 0.38 + 0.62 * Math.min(1, sails / 6);
}

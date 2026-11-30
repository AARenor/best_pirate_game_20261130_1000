// Cargo, crew and harbour prices: every load or hire is a trade against speed or gunnery.
export const GOODS = [
  { key: 'rum', name: 'Rum casks', weight: 2 },
  { key: 'spice', name: 'Spice chests', weight: 1 },
  { key: 'silk', name: 'Silk bales', weight: 3 },
];

export const ROLES = [
  { key: 'helm', name: 'Helmsman', effect: 'quicker helm', cost: 28 },
  { key: 'gunner', name: 'Gunner', effect: 'faster, heavier guns', cost: 34 },
  { key: 'cooper', name: 'Cooper', effect: '+4 hold space', cost: 24 },
  { key: 'hand', name: 'Sailhand', effect: 'more drive', cost: 22 },
];

export function createEconomy() {
  return { gold: 60, cargo: { rum: 2, spice: 1, silk: 0 }, crew: { helm: 2, gunner: 1, cooper: 1, hand: 2 } };
}

export function cargoCount(econ) {
  return GOODS.reduce((total, good) => total + econ.cargo[good.key], 0);
}

export function cargoWeight(econ) {
  return GOODS.reduce((total, good) => total + econ.cargo[good.key] * good.weight, 0);
}

export function holdCapacity(econ) {
  return 8 + econ.crew.cooper * 6;
}

export function buyGood(econ, key, port) {
  const cost = port.price[key];
  if (econ.gold < cost || cargoCount(econ) >= holdCapacity(econ)) return false;
  econ.gold -= cost;
  econ.cargo[key]++;
  return true;
}

export function sellGood(econ, key, port) {
  if (econ.cargo[key] <= 0) return false;
  econ.cargo[key]--;
  econ.gold += port.price[key] + 5;
  return true;
}

export function hireSailor(econ, role) {
  const found = ROLES.find((r) => r.key === role);
  if (!found || econ.gold < found.cost) return false;
  econ.gold -= found.cost;
  econ.crew[role]++;
  return true;
}

export function repairHull(econ, player) {
  const cost = 22;
  if (econ.gold < cost || player.hull >= player.maxHull) return false;
  econ.gold -= cost;
  player.hull = Math.min(player.maxHull, player.hull + 35);
  return true;
}

// Cargo and crew: every crate adds weight and every station adds a real advantage.
export const GOODS = [
  { key: 'rum', name: 'Rum casks', weight: 2, base: 12 },
  { key: 'spice', name: 'Spice chests', weight: 3, base: 24 },
  { key: 'silk', name: 'Silk bales', weight: 2, base: 40 },
];

export function createEconomy() {
  return {
    gold: 90,
    cargo: { rum: 1, spice: 1, silk: 1 },
    crew: { helms: 1, gunners: 2, riggers: 2 },
    capacity: 14,
    loaded: 0,
  };
}

export function cargoLoad(econ) {
  let total = 0;
  for (const good of GOODS) total += econ.cargo[good.key] * good.weight;
  econ.loaded = total;
  return total;
}
export function loadFactor(econ) {
  const load = cargoLoad(econ);
  const capacity = 11 + econ.crew.riggers * 1.5;
  return Math.max(.58, 1 - load / capacity * .42);
}

export function marketPrice(port, key) { return port.prices[key] || GOODS.find(g => g.key === key).base; }

export function buyCargo(econ, port, key) {
  const good = GOODS.find(g => g.key === key);
  if (!good) return false;
  const price = Math.round(marketPrice(port, key) * .72);
  if (econ.gold < price || cargoLoad(econ) + good.weight > econ.capacity) return false;
  econ.gold -= price;
  econ.cargo[key] += 1;
  cargoLoad(econ);
  return true;
}

export function sellCargo(econ, port, key) {
  if (!econ.cargo[key]) return false;
  econ.cargo[key] -= 1;
  econ.gold += marketPrice(port, key);
  cargoLoad(econ);
  return true;
}

export function hireCrew(econ, station) {
  const price = station === 'gunners' ? 36 : 30;
  if (!(station in econ.crew) || econ.gold < price || econ.crew[station] >= 5) return false;
  econ.gold -= price;
  econ.crew[station] += 1;
  return true;
}

export function repairHull(econ, player) {
  if (econ.gold < 24 || player.hull >= 100) return false;
  econ.gold -= 24;
  player.hull = Math.min(100, player.hull + 45);
  return true;
}

export function crewTotal(econ) {
  return econ.crew.helms + econ.crew.gunners + econ.crew.riggers;
}

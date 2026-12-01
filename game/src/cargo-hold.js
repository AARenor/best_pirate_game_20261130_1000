// Cargo weight knocks speed off the hull. Powder lengthens the cannon arc.

const TONS = { oil: 1.1, soot: 0.8, powder: 0.95, nails: 1.15 };
const PRICE = { oil: 36, soot: 18, powder: 24, nails: 16 };

export function cargoWeightTons(hold) {
  return hold.oil * TONS.oil + hold.soot * TONS.soot + hold.powder * TONS.powder + hold.nails * TONS.nails;
}

export function cargoTradesAgainstSpeed(tons) {
  const lost = Math.min(0.42, tons * 0.012);
  return { tons, lost, lightTons: 6.6, lightLost: Math.min(0.42, 6.6 * 0.012) };
}

export function jettisonCask(hold) {
  const next = { ...hold };
  if (next.soot > 0) next.soot -= 1;
  else if (next.nails > 1) next.nails -= 1;
  else if (next.oil > 1) next.oil -= 1;
  else if (next.powder > 1) next.powder -= 1;
  else return hold;
  return next;
}

export function quoteGood(id) {
  return PRICE[id] ?? 0;
}

export function sellGood(hold, coin, id, landed) {
  if ((hold[id] ?? 0) <= 0) return { hold, coin, landed };
  const next = { ...hold, [id]: hold[id] - 1 };
  const oilLanded = landed + (id === 'oil' ? 1 : 0);
  return { hold: next, coin: coin + quoteGood(id), landed: oilLanded };
}

export function buyGood(hold, coin, id) {
  const price = quoteGood(id);
  if (coin < price) return { hold, coin };
  return { hold: { ...hold, [id]: hold[id] + 1 }, coin: coin - price };
}

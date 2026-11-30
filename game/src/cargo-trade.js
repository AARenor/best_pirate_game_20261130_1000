// Hold and quay trade. Weight slows the hull. Powder is what the arc spends.

export function createCargoTrade() {
  return { salt: 4, copper: 2, powder: 3, timber: 1, coin: 18 };
}

export function cargoWeight(cargo) {
  return cargo.salt * 1 + cargo.copper * 1.35 + cargo.powder * 1.15 + cargo.timber * 1.7;
}

export function speedLoss(cargo) {
  return Math.min(0.42, cargoWeight(cargo) / 40);
}

const PRICE = { salt: 3, copper: 6, powder: 4, timber: 3 };

export function tradeGood(cargo, island, good, buying) {
  if (!island) return 'no quay';
  if (buying) {
    if (!island.sells.includes(good)) return `${island.name} does not stock ${good}`;
    const price = PRICE[good];
    if (cargo.coin < price) return 'not enough coin';
    cargo.coin -= price;
    cargo[good] += 1;
    return `bought ${good}`;
  }
  if (!island.buys.includes(good)) return `${island.name} does not buy ${good}`;
  if (cargo[good] < 1) return `no ${good} aboard`;
  cargo[good] -= 1;
  cargo.coin += PRICE[good];
  return `sold ${good}`;
}

export function canLandLedger(cargo, island) {
  return Boolean(island && island.id === 'caldera' && cargo.copper >= 4);
}

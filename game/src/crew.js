// Crew stations, cargo mass and the port ledger. Every number here trades one
// virtue against another: bodies at the guns reload faster, bodies on the sheet
// answer the helm faster, and a heavy hold slows both.

export class CrewAndHold {
  constructor() {
    this.gunners = 3;
    this.sailors = 3;
    this.traders = 2;
    this.spice = 3;
    this.silk = 2;
    this.powder = 4;
    this.shot = 12;
    this.gold = 48;
    this.tradesMade = 0;
  }

  get totalCrew() {
    return this.gunners + this.sailors + this.traders;
  }

  get crates() {
    return this.spice + this.silk;
  }

  massDrag() {
    return Math.min(0.3, this.crates * 0.016);
  }

  reloadSeconds() {
    return Math.max(0.62, 1.95 - this.gunners * 0.11);
  }

  sailorBonus() {
    return this.sailors - 3;
  }

  // Move one hand into a station; the hand comes from the fullest other station.
  assign(role) {
    if (!(role in { gunners: 1, sailors: 1, traders: 1 })) return null;
    if (this[role] >= this.totalCrew - 1) return 'One hand must keep the sheet and helm.';
    let donor = null;
    for (const other of ['gunners', 'sailors', 'traders']) {
      if (other !== role && (!donor || this[other] > this[donor])) donor = other;
    }
    if (!donor || this[donor] <= 1) return 'No spare hands to move.';
    this[donor]--;
    this[role]++;
    return `${donor.slice(0, -1)} moved to ${role.slice(0, -1)}.`;
  }

  price(base) {
    return Math.round(base * (1 + this.traders * 0.045));
  }

  // All port transactions return a sentence for the ship's log.
  trade(kind, ship) {
    if (kind === 'sell') {
      if (this.spice <= 0) return 'No spice left in the hold.';
      this.spice--;
      const earned = this.price(25);
      this.gold += earned;
      this.tradesMade++;
      return `Sold spice for ${earned} gold. The hull sits higher in the water.`;
    }
    if (kind === 'powder') {
      if (this.gold < 18) return 'Not enough gold for powder.';
      this.gold -= 18;
      this.shot += 6;
      this.powder += 2;
      this.tradesMade++;
      return 'Six shot and two kegs aboard. The guns are grateful.';
    }
    if (kind === 'crew') {
      if (this.gold < 20) return 'Not enough gold to hire.';
      if (this.totalCrew >= 12) return 'The hold is too crowded already.';
      this.gold -= 20;
      this.traders++;
      this.tradesMade++;
      return 'A new hand signed on for the trader’s berth.';
    }
    if (kind === 'repair') {
      if (this.gold < 16) return 'Not enough gold for the shipwright.';
      if (ship.hull >= ship.maxHull) return 'The hull is sound already.';
      this.gold -= 16;
      ship.hull = Math.min(ship.maxHull, ship.hull + 3);
      this.tradesMade++;
      return 'Shipwright knocked three planks back into place.';
    }
    return 'You cast off from Brass Quay.';
  }
}

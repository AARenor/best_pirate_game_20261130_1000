// Hold weight trades against speed. Rations for extra hands count too.

export function holdTons(cargo, crewCount) {
  const goods = cargo.spice + cargo.timber + cargo.powder + cargo.silk;
  return goods + crewCount * 0.35;
}

export function speedFromHold(cargo, crewCount) {
  const tons = holdTons(cargo, crewCount);
  const penalty = Math.min(0.42, tons / 78);
  return { tons, penalty, factor: 1 - penalty };
}

export function describeCargo(cargo, crewCount) {
  const speed = speedFromHold(cargo, crewCount);
  return {
    line: `${cargo.spice}t spice · ${cargo.timber}t timber · ${cargo.powder}t powder · ${cargo.silk}t silk`,
    trade: `${speed.tons.toFixed(0)}/40 t in the hold · −${Math.round(speed.penalty * 100)}% speed`,
    ...speed,
  };
}

export function sellSpice(cargo, tons) {
  const moved = Math.min(tons, cargo.spice);
  cargo.spice -= moved;
  return moved;
}

export function buyPowder(cargo, tons) {
  const room = 40 - (cargo.spice + cargo.timber + cargo.powder + cargo.silk);
  const moved = Math.min(tons, Math.max(0, room));
  cargo.powder += moved;
  return moved;
}

export function takeBell(cargo) {
  if (cargo.bell) return false;
  cargo.bell = true;
  cargo.silk += 1;
  return true;
}

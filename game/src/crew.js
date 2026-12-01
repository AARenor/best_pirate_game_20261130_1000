// Hands trade between sails and guns. More on the guns reloads faster and slows the sail drive.

export function crewTotal(crew) {
  return crew.sails + crew.guns + crew.repair;
}

export function sailHandsFactor(crew) {
  const total = Math.max(1, crewTotal(crew));
  return 0.5 + 0.5 * (crew.sails / total);
}

export function gunReloadSeconds(crew) {
  const total = Math.max(1, crewTotal(crew));
  const share = crew.guns / total;
  return 4.4 - share * 2.8;
}

export function repairPerSecond(crew) {
  return crew.repair * 0.22;
}

export function shiftCrew(crew, toward) {
  if (toward === 'sails' && crew.guns > 1) {
    crew.guns -= 1;
    crew.sails += 1;
    return 'A hand leaves the guns for the sails';
  }
  if (toward === 'guns' && crew.sails > 1) {
    crew.sails -= 1;
    crew.guns += 1;
    return 'A hand leaves the sails for the guns';
  }
  if (toward === 'repair' && crew.sails > 1) {
    crew.sails -= 1;
    crew.repair += 1;
    return 'A hand goes below to repair';
  }
  return null;
}

export function hireHand(crew, berth) {
  if (crewTotal(crew) >= 14) return false;
  if (berth === 'guns') crew.guns += 1;
  else crew.sails += 1;
  return true;
}

export function describeCrew(crew) {
  const reload = gunReloadSeconds(crew);
  const drive = sailHandsFactor(crew);
  return {
    line: `${crew.sails} sails · ${crew.guns} guns · ${crew.repair} repair`,
    trade: `sail drive ${Math.round(drive * 100)}% · reload ${reload.toFixed(1)}s`,
    reload,
    drive,
  };
}

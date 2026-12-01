// Voyage state for Lampblack: the brig Wick on the Lampblack Cays.

export const HANDS_TOTAL = 22;

export function freshHold() {
  return { oil: 6, soot: 3, powder: 5, nails: 4 };
}

export function freshHands() {
  return { sails: 10, guns: 8, pumps: 4 };
}

export function makeVoyage() {
  return {
    x: 500,
    y: 400,
    heading: 0,
    helm: 0,
    sail: 1,
    windFrom: -Math.PI / 2,
    windKn: 15,
    hands: freshHands(),
    hold: freshHold(),
    coin: 240,
    hull: 100,
    oilLanded: 0,
    reload: 0,
    aim: { x: 620, y: 640 },
    mouseAimed: false,
    shots: [],
    splashes: [],
    kick: 0,
    docked: null,
    won: null,
    frozen: false,
    time: 0,
    log: 'Sail ho.',
  };
}

export const voyage = makeVoyage();

export function resetVoyage(mode) {
  const next = makeVoyage();
  Object.keys(voyage).forEach((key) => {
    voyage[key] = next[key];
  });
  voyage.hands = freshHands();
  voyage.hold = freshHold();
  if (mode === 'cover') arrangeCover();
  else if (mode === 'wind') arrangeWind();
  else if (mode === 'trade') arrangeTrade();
  else if (mode === 'cannon') arrangeCannon();
  else arrangeCover();
  if (mode === 'cover' || mode === 'wind' || mode === 'trade' || mode === 'cannon') voyage.frozen = true;
}

function arrangeCover() {
  voyage.x = 500;
  voyage.y = 400;
  voyage.heading = 0.08;
  voyage.sail = 1;
  voyage.windFrom = -Math.PI / 2;
  voyage.windKn = 15;
  voyage.aim = { x: 575, y: 595 };
  voyage.splashes = [{ x: 628, y: 676, age: 0.28, life: 1.5 }];
  voyage.shots = [{ t: 0.62, age: 0.2 }];
  voyage.log = 'Sail ho. Cinnabar on the horizon.';
}

function arrangeWind() {
  voyage.x = 360;
  voyage.y = 470;
  voyage.heading = -2.35;
  voyage.sail = 0.72;
  voyage.windFrom = -Math.PI / 2;
  voyage.windKn = 17;
  voyage.aim = { x: 240, y: 560 };
  voyage.hands = { sails: 14, guns: 5, pumps: 3 };
  voyage.log = 'Close-hauled for Soot Quay. The wind takes the knots.';
}

function arrangeTrade() {
  voyage.x = 230;
  voyage.y = 430;
  voyage.heading = -1.35;
  voyage.sail = 0.35;
  voyage.docked = 'soot';
  voyage.hold = { oil: 6, soot: 2, powder: 4, nails: 5 };
  voyage.coin = 188;
  voyage.log = 'Alongside Soot Quay. Weight still sits on the hull.';
}

function arrangeCannon() {
  voyage.x = 520;
  voyage.y = 560;
  voyage.heading = 0.22;
  voyage.sail = 0.8;
  voyage.hull = 86;
  voyage.aim = { x: 610, y: 760 };
  voyage.shots = [{ t: 0.92, age: 0.15 }];
  voyage.splashes = [{ x: 600, y: 748, age: 0.18, life: 1.6, heavy: true }];
  voyage.kick = 5;
  voyage.won = 'cinnabar';
  voyage.log = 'Cinnabar strikes her colours.';
}

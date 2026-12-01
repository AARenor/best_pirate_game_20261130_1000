// Named places on the Sable Reach, each on a different bearing.

import { bearingTo, formatNm, yardsBetween } from './geom.js';

export function makePlaces() {
  return [
    { id: 'spit', name: 'North Spit', x: 2360, y: 5200, kind: 'trade', note: 'trader' },
    { id: 'cay', name: 'Bell Cay', x: 5680, y: 1880, kind: 'prize', note: 'deliver the Bell' },
    { id: 'wreck', name: 'Marlin Wreck', x: 620, y: 1040, kind: 'cache', note: 'the Bell is here' },
  ];
}

export function bearingsFrom(shipX, shipY, places) {
  return places.map((place) => {
    const yards = yardsBetween(shipX, shipY, place.x, place.y);
    return {
      ...place,
      yards,
      bearing: bearingTo(shipX, shipY, place.x, place.y),
      label: formatNm(yards),
    };
  });
}

export function nearestPlace(shipX, shipY, places, limit) {
  let best = null;
  for (const place of places) {
    const yards = yardsBetween(shipX, shipY, place.x, place.y);
    if (yards <= limit && (best === null || yards < best.yards)) best = { ...place, yards };
  }
  return best;
}

export function soundings() {
  return [
    { x: 1760, y: 2140, fathom: 18 },
    { x: 2200, y: 2360, fathom: 12 },
    { x: 2520, y: 2080, fathom: 9 },
    { x: 1960, y: 2680, fathom: 7 },
    { x: 2860, y: 1960, fathom: 4 },
    { x: 1600, y: 2500, fathom: 14 },
  ];
}

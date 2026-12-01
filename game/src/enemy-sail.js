// Enemy sails. Cinnabar is a lateen xebec. Kelp is a lugger. Different silhouettes.

export function makeFoes() {
  return [
    {
      id: 'cinnabar',
      name: 'CINNABAR',
      rig: 'lateen',
      x: 575,
      y: 595,
      heading: Math.PI,
      hull: 88,
      maxHull: 88,
      speed: 11,
      reload: 2.4,
      sail: '#e24b38',
      hullColor: '#6a2a18',
    },
    {
      id: 'kelp',
      name: 'KELP',
      rig: 'lug',
      x: 390,
      y: 640,
      heading: 0.4,
      hull: 54,
      maxHull: 54,
      speed: 8,
      reload: 5,
      sail: '#2f6b45',
      hullColor: '#1c2a22',
    },
  ];
}

export const foes = makeFoes();

export function resetFoes(mode) {
  const next = makeFoes();
  foes.length = 0;
  if (mode === 'wind') {
    next[0].x = 180;
    next[0].y = 640;
    next[1].x = 250;
    next[1].y = 700;
  } else if (mode === 'trade') {
    next[0].x = 80;
    next[0].y = 640;
    next[1].x = 420;
    next[1].y = 700;
  } else if (mode === 'cannon') {
    next[0].x = 600;
    next[0].y = 760;
    next[0].hull = 0;
    next[1].x = 360;
    next[1].y = 680;
    next[1].hull = 40;
  }
  foes.push(...next);
}

export function enemySailOnHorizon(foe, dist) {
  return foe.hull > 0 && dist > 150;
}

export function stepEnemySails(dt, player, onHitPlayer) {
  for (const foe of foes) {
    if (foe.hull <= 0) continue;
    const ang = Math.atan2(player.x - foe.x, player.y - foe.y);
    const diff = Math.atan2(Math.sin(ang - foe.heading), Math.cos(ang - foe.heading));
    foe.heading += Math.max(-0.7, Math.min(0.7, diff)) * dt;
    foe.x += Math.sin(foe.heading) * foe.speed * dt;
    foe.y += Math.cos(foe.heading) * foe.speed * dt;
    foe.reload -= dt;
    const dist = Math.hypot(player.x - foe.x, player.y - foe.y);
    if (foe.reload <= 0 && dist < 210) {
      foe.reload = foe.rig === 'lateen' ? 4.2 : 6;
      onHitPlayer(foe, 7);
    }
  }
}

export function damageFoe(id, amount) {
  const foe = foes.find((item) => item.id === id);
  if (!foe || foe.hull <= 0) return null;
  foe.hull = Math.max(0, foe.hull - amount);
  return foe;
}

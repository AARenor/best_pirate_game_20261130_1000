// The crew and cargo ledger, the wind pennant, and the folded chart.

import { compassName } from './geom.js';
import { bearingsFrom } from './chart.js';
import { describeCargo } from './cargo.js';
import { crewTotal, describeCrew } from './crew.js';
import { describeWind } from './wind.js';

export function syncLedger(world) {
  const wind = describeWind(world.heading, world.windFrom, world.windKnots, world.trim);
  const crew = describeCrew(world.crew);
  const cargo = describeCargo(world.cargo, crewTotal(world.crew));
  setText('wind-line', wind.line);
  setText('wind-sub', `${compassName(world.heading)} · ${wind.name} · ship ${world.speedKnots.toFixed(1)} kn`);
  setText('crew-line', crew.line);
  setText('crew-trade', crew.trade);
  setText('cargo-line', cargo.line);
  setText('cargo-trade', cargo.trade);
  const ready = world.reload <= 0 ? 'READY' : `${world.reload.toFixed(1)}s`;
  setText('gun-line', `${world.rounds} rounds · ${ready}`);
  setText('gun-trade', `reload ${crew.reload.toFixed(1)}s with ${world.crew.guns} on the guns`);
  setText('contract-line', world.cargo.bell
    ? 'The Bell is aboard. Deliver it to Bell Cay, or strike the Nun.'
    : 'Strike the Cobalt Nun, or carry the Bell to Bell Cay.');
  const list = document.getElementById('bearing-list');
  list.replaceChildren();
  for (const place of bearingsFrom(world.x, world.y, world.places)) {
    const row = document.createElement('div');
    row.className = 'bearing';
    row.dataset.place = place.id;
    const name = document.createElement('b');
    name.textContent = place.name;
    const dist = document.createElement('i');
    dist.textContent = `${compassName(place.bearing)} ${place.label}`;
    row.append(name, dist);
    list.append(row);
  }
  drawPennant(wind);
  const trade = document.getElementById('trade-ledger');
  const place = world.places.find((item) => item.id === world.docked);
  trade.classList.toggle('hidden', !place);
  if (place) fillTrade(world, place, cargo, crew);
  const banner = document.getElementById('banner');
  banner.classList.toggle('hidden', !world.won && !world.lost);
  if (world.won) {
    setText('banner-title', 'STRUCK');
    setText('banner-sub', world.winReason);
  } else if (world.lost) {
    setText('banner-title', 'HULLED');
    setText('banner-sub', world.winReason + ' Press R.');
  }
  const status = document.getElementById('status');
  status.textContent = `${wind.line}. ${crew.line}. ${cargo.trade}. ${world.note}`;
}

function fillTrade(world, place, cargo, crew) {
  setText('trade-title', place.name.toUpperCase());
  const body = document.getElementById('trade-body');
  body.textContent = `${place.note}. Gold ${world.gold}. ${cargo.trade}. ${crew.trade}.`;
  const actions = document.getElementById('trade-actions');
  actions.replaceChildren();
  if (place.kind === 'trade') {
    addTrade(actions, 'sell-spice', 'Sell 4t spice · lighter, faster');
    addTrade(actions, 'buy-powder', 'Buy powder · guns fed, slower');
    addTrade(actions, 'hire', 'Hire a gunner · faster reload, more drag');
  } else if (place.kind === 'cache') {
    addTrade(actions, 'bell', world.cargo.bell ? 'Bell already aboard' : 'Take the Bell aboard');
  } else if (place.kind === 'prize') {
    addTrade(actions, 'deliver', 'Deliver the Bell');
  }
  addTrade(actions, 'cast-off', 'Cast off');
}

function addTrade(parent, action, label) {
  const button = document.createElement('button');
  button.type = 'button';
  button.dataset.action = action;
  button.textContent = label;
  parent.append(button);
}

function drawPennant(wind) {
  const canvas = document.getElementById('wind-flag');
  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, 54, 54);
  ctx.save();
  ctx.translate(27, 27);
  ctx.strokeStyle = '#8d5a32';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(0, 0, 22, 0, Math.PI * 2);
  ctx.stroke();
  const from = (windFromRad(wind.line) );
  ctx.rotate(from);
  ctx.fillStyle = '#d7e27a';
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(16, 5);
  ctx.lineTo(16, -5);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
  ctx.fillStyle = '#f4ead6';
  ctx.font = '700 11px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('N', 27, 12);
}

function windFromRad(line) {
  const match = line.match(/FROM ([A-Z]+)/);
  const names = ['E', 'ENE', 'NE', 'NNE', 'N', 'NNW', 'NW', 'WNW', 'W', 'WSW', 'SW', 'SSW', 'S', 'SSE', 'SE', 'ESE'];
  const index = Math.max(0, names.indexOf(match ? match[1] : 'N'));
  return -index * Math.PI / 8;
}

function setText(id, text) {
  const node = document.getElementById(id);
  if (node) node.textContent = text;
}

export function bindLedger(onTrade, onCrew, onBearing) {
  document.getElementById('to-sails').addEventListener('click', () => onCrew('sails'));
  document.getElementById('to-guns').addEventListener('click', () => onCrew('guns'));
  document.getElementById('trade-actions').addEventListener('click', (event) => {
    const button = event.target.closest('button');
    if (button) onTrade(button.dataset.action);
  });
  document.getElementById('bearing-list').addEventListener('click', (event) => {
    const row = event.target.closest('.bearing');
    if (row) onBearing(row.dataset.place);
  });
}

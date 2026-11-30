// The chart-room readouts: everything the captain needs without leaving the helm.
import { GOODS, ROLES, cargoCount, holdCapacity } from './trade.js';
import { pointName } from './wind.js';

export function cacheDom() {
  const ids = ['objective', 'clock', 'gold', 'seals', 'wind', 'windfill', 'shipname', 'hullbar', 'hullnum', 'speedbar',
    'speednum', 'sailbar', 'sailnum', 'cargocap', 'cargolist', 'crewcount', 'crewlist', 'handling', 'needle',
    'windlabel', 'pointlabel', 'contacts', 'ports', 'eventlog', 'reload', 'portmodal', 'porttitle', 'portblurb',
    'marketrows', 'crewrows', 'deliver', 'leaveport', 'intro', 'start', 'endcard', 'endtitle', 'endtext', 'again'];
  const dom = {};
  for (const id of ids) dom[id] = document.getElementById(id);
  return dom;
}

export function logEvent(state, message) {
  state.events.push(message);
  if (state.events.length > 5) state.events.shift();
  state.logDirty = true;
}

export function updateHud(state, dom) {
  const { player, wind, guns, econ, raiders, world } = state;
  dom.clock.textContent = formatClock(state.timeLeft);
  dom.gold.textContent = String(econ.gold);
  dom.seals.textContent = `${state.seals} / 3`;
  dom.wind.textContent = `${pointName(wind.dir).split('-').map((p) => p[0]).join('-')} · ${(wind.speed + wind.gust).toFixed(0)} kn`;
  dom.windfill.style.width = `${Math.min(100, (wind.speed + wind.gust) * 9)}%`;
  dom.objective.textContent = state.seals >= 3 ? 'Carry the chart home to Gullhaven' : `Sink ${3 - state.seals} more raider${state.seals === 2 ? '' : 's'} for war seals`;
  dom.hullbar.style.width = `${Math.max(0, player.hull)}%`;
  dom.hullnum.textContent = `${Math.round(player.hull)}`;
  dom.speedbar.style.width = `${Math.min(100, player.speed * 1.1)}%`;
  dom.speednum.textContent = `${player.speed.toFixed(1)} kn`;
  dom.sailbar.style.width = `${player.trim * 100}%`;
  dom.sailnum.textContent = `${Math.round(player.trim * 100)}%`;
  dom.cargocap.textContent = `${cargoCount(econ)} / ${holdCapacity(econ)}`;
  dom.cargolist.innerHTML = GOODS.map((good) => `<div class="cargorow"><span>${good.name}</span><span class="w">${good.weight}t</span><span class="qty">${econ.cargo[good.key]}</span></div>`).join('');
  dom.crewcount.textContent = `${Object.values(econ.crew).reduce((a, b) => a + b, 0)} souls`;
  dom.crewlist.innerHTML = ROLES.map((role) => `<div class="crewrow"><span class="icon">${role.key[0].toUpperCase()}</span><span>${role.name} <small>· ${role.effect}</small></span><b>${econ.crew[role.key]}</b></div>`).join('');
  dom.handling.textContent = state.driveHint;
  dom.needle.style.transform = `rotate(${(-wind.dir * 180) / Math.PI + 90}deg)`;
  dom.windlabel.textContent = pointName(wind.dir);
  dom.pointlabel.textContent = state.driveHint;
  dom.contacts.innerHTML = raiders.filter((r) => r.alive).map((r) => {
    const dist = Math.round(Math.hypot(r.x - player.x, r.y - player.y));
    return `<div class="contactrow"><span class="dot"></span><span class="name">${r.name}</span><span class="hp"><i style="width:${(r.hp / r.maxHp) * 100}%"></i></span><span class="dist">${dist}m</span></div>`;
  }).join('') || '<div class="contactrow">SEAS CLEAR — ALL SEALS TAKEN</div>';
  dom.ports.innerHTML = world.ports.map((p) => {
    const dist = Math.round(Math.hypot(p.x - player.x, p.y - player.y));
    return `<div class="portrow"><span class="dot"></span><span class="name">${p.name}</span><span class="dist">${dist}m</span></div>`;
  }).join('');
  if (state.logDirty) {
    dom.eventlog.innerHTML = state.events.map((e) => `<div>${e}</div>`).join('');
    state.logDirty = false;
  }
  dom.reload.textContent = guns.cooldown > 0 ? `RELOADING ${'▮'.repeat(Math.ceil(guns.cooldown * 4))}` : 'GUNS READY';
  dom.reload.style.color = guns.cooldown > 0 ? '#d16548' : '#88d5c8';
}

export function renderPortModal(state, dom) {
  const port = state.dockedPort;
  if (!port) return;
  dom.porttitle.textContent = port.name.toUpperCase();
  dom.portblurb.textContent = port.note;
  const goods = GOODS.map((g) => `<div class="traderow"><span>${g.name} <small>(${state.econ.cargo[g.key]} held)</small></span><button data-act="buy-${g.key}">BUY ${port.price[g.key]}g</button><button data-act="sell-${g.key}">SELL ${port.price[g.key] + 5}g</button></div>`).join('');
  dom.marketrows.innerHTML = goods;
  dom.crewrows.innerHTML = ROLES.map((r) => `<div class="traderow"><span>${r.name} · ${r.effect} <small>(${state.econ.crew[r.key]})</small></span><button data-act="hire-${r.key}">HIRE ${r.cost}g</button></div>`).join('') + `<div class="traderow"><span>Refit hull <small>(${Math.round(state.player.hull)}/100)</small></span><button data-act="repair">MEND 22g</button></div>`;
  dom.deliver.classList.toggle('hidden', !(port.name === 'Gullhaven' && state.seals >= 3));
}

export function showEnding(state, dom, won) {
  dom.endtitle.textContent = won ? 'THE SALT CROWN IS YOURS' : 'THE TIDE HAS TURNED';
  dom.endtext.innerHTML = won
    ? `The chart is safe in Gullhaven. Three raiders sunk, <b>${state.guns.shotsFired}</b> cannon volleys fired and <b>${state.econ.gold}</b> gold in the hold, with <b>${formatClock(state.timeLeft)}</b> left on the sea clock.`
    : `The Salt Wren is adrift. You took <b>${state.seals}</b> war seals and <b>${state.econ.gold}</b> gold before the clock ran out. Another voyage awaits.`;
  dom.endcard.classList.remove('hidden');
}

function formatClock(seconds) {
  const s = Math.max(0, Math.ceil(seconds));
  return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
}

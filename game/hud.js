// HUD: the paper ledger, enemy intelligence, port sheet and end card.
import { GOODS, cargoLoad, crewTotal, marketPrice } from './economy.js';
import { compassPoint } from './wind.js';

export function cacheDom() {
  const ids = ['objective', 'clock', 'gold', 'seals', 'windread', 'windmini', 'hullbar', 'hullnum',
    'speedbar', 'speednum', 'sailbar', 'sailnum', 'cargoweight', 'cargolist', 'crewcount', 'crewlist',
    'handling', 'contacts', 'ports', 'eventlog', 'reloadbar', 'gunstate', 'windhint', 'portmodal',
    'porttitle', 'portblurb', 'marketrows', 'crewrows', 'deliver', 'leaveport', 'intro', 'start',
    'endcard', 'endtitle', 'endtext', 'endcrest', 'again'];
  const dom = {};
  for (const id of ids) dom[id] = document.getElementById(id);
  return dom;
}

export function logEvent(state, text) {
  state.events.unshift(text);
  state.events.length = Math.min(state.events.length, 4);
  state.logDirty = true;
}

export function updateHud(state, dom, drive) {
  const { player, wind, guns, econ, raiders, world } = state;
  dom.clock.textContent = formatClock(state.timeLeft);
  dom.gold.textContent = String(econ.gold);
  dom.seals.textContent = `${state.seals} / 3`;
  dom.windread.textContent = `${compassPoint(wind.dir)} · ${wind.speed.toFixed(0)} kn`;
  dom.windmini.style.width = `${Math.round(wind.speed / 18 * 100)}%`;
  dom.hullbar.style.width = `${Math.max(0, player.hull)}%`;
  dom.hullnum.textContent = String(Math.max(0, Math.round(player.hull)));
  dom.speedbar.style.width = `${Math.min(100, player.speed / 1.7)}%`;
  dom.speednum.textContent = `${(player.speed / 10).toFixed(1)} kn`;
  dom.sailbar.style.width = `${Math.round(player.trim * 100)}%`;
  dom.sailnum.textContent = `${Math.round(player.trim * 100)}%`;
  dom.cargoweight.textContent = `${cargoLoad(econ)} / ${econ.capacity} crates`;
  dom.crewcount.textContent = `${crewTotal(econ)} hands`;
  dom.handling.textContent = drive.quality < .42
    ? 'In the wind’s eye — bear away and trim!'
    : `Canvas ${Math.round(drive.trimFit * 100)}% efficient · cargo ${cargoLoad(econ)} crates aboard.`;
  dom.windhint.textContent = drive.quality < .42 ? 'Close-hauled' : drive.quality < .7 ? 'Beam reach' : 'Running free';
  dom.reloadbar.style.width = `${Math.round((1 - guns.cooldown / guns.reload) * 100)}%`;
  dom.gunstate.textContent = guns.cooldown > .02 ? 'LOADING' : 'READY · FIRE!';
  dom.objective.textContent = state.seals >= 3 ? 'Chart secured — press E to hail a pilot' : `Sink ${3 - state.seals} more raider${3 - state.seals === 1 ? '' : 's'} · then dock at Gullhaven`;

  dom.cargolist.innerHTML = GOODS.map(g => `<div><span>${g.name}</span><b>×${econ.cargo[g.key]}</b></div>`).join('');
  const stations = [['HELM', 'helms'], ['GUNS', 'gunners'], ['SAILS', 'riggers']];
  dom.crewlist.innerHTML = stations.map(([label, key]) => `<div><span>${label}</span><b>${econ.crew[key]} hands</b></div>`).join('');
  dom.contacts.innerHTML = raiders.map(e => `
    <div class="contact ${e.alive ? '' : 'sunk'}">
      <b>${e.name}</b><span> ${e.alive ? `${Math.round(Math.hypot(e.x - player.x, e.y - player.y) / 10)} m` : 'SUNK'}</span>
      <div class="enemybar"><i style="width:${Math.max(0, e.hp / e.maxHp * 100)}%"></i></div>
    </div>`).join('');
  dom.ports.innerHTML = world.ports.map(p => {
    const dist = Math.round(Math.hypot(p.x - player.x, p.y - player.y) / 10);
    return `<div class="portline"><span>${p.name}</span><b>${dist} m ${dist < 13 ? '· E TO DOCK' : ''}</b></div>`;
  }).join('');
  if (state.logDirty) {
    dom.eventlog.innerHTML = state.events.map(t => `<div>${t}</div>`).join('');
    state.logDirty = false;
  }
}

function formatClock(seconds) {
  const s = Math.max(0, Math.ceil(seconds));
  return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
}

export function renderPortModal(state, dom) {
  const port = state.dockedPort;
  if (!port) return;
  dom.porttitle.textContent = port.name.toUpperCase();
  dom.portblurb.textContent = `${port.note} · Gold: ${state.econ.gold}`;
  dom.marketrows.innerHTML = GOODS.map(g => `
    <div class="marketrow"><span>${g.name} <em>×${state.econ.cargo[g.key]}</em></span>
      <em>${marketPrice(port, g.key)}g</em>
      <button class="small" data-action="sell-${g.key}">SELL</button>
      <button class="small" data-action="buy-${g.key}">BUY</button></div>`).join('');
  dom.crewrows.innerHTML = `
    <div class="crewrow"><span>Gunners <em>×${state.econ.crew.gunners}</em></span><em>36g</em><button class="small" data-action="hire-gunners">HIRE</button></div>
    <div class="crewrow"><span>Riggers <em>×${state.econ.crew.riggers}</em></span><em>30g</em><button class="small" data-action="hire-riggers">HIRE</button></div>
    <div class="crewrow"><span>Helmsmen <em>×${state.econ.crew.helms}</em></span><em>30g</em><button class="small" data-action="hire-helms">HIRE</button></div>
    <div class="crewrow"><span>Repair hull <em>${Math.round(state.player.hull)}%</em></span><em>24g</em><button class="small" data-action="repair">MEND</button></div>`;
  dom.deliver.classList.toggle('hidden', !((port.name === 'Gullhaven' || port.name === 'Pilot Boat') && state.seals >= 3));
}

export function showEnding(state, dom, won) {
  dom.endtitle.textContent = won ? 'THE CHART IS HOME' : state.player.hull <= 0 ? 'THE WREN GOES DOWN' : 'THE TIDE HAS TURNED';
  dom.endtext.textContent = won
    ? `Three raids sunk, ${gunsSummary(state)} shots fired and the crown chart delivered with ${Math.ceil(state.timeLeft)} seconds of tide to spare.`
    : `Sea seals ${state.seals}/3 · ${gunsSummary(state)} shots fired. The chart is still in privateer hands.`;
  dom.endcrest.textContent = won ? 'BT' : '✕';
  dom.endcard.classList.remove('hidden');
}

function gunsSummary(state) {
  return `${state.guns.shots}`;
}

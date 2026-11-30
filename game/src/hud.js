// The brass-and-parchment instrument panel. Every reading comes from the live
// simulation, so a screenshot of the HUD is also a screenshot of the rules.
import { drawMinimap } from './minimap.js';

function byId(id) {
  return document.getElementById(id);
}

export class HUD {
  constructor(chart) {
    this.chart = chart;
    this.nodes = {
      speed: byId('ro-speed'), hull: byId('ro-hull'), shot: byId('ro-shot'),
      gold: byId('ro-gold'), time: byId('ro-time'), objective: byId('objective-text'),
      bearing: byId('wind-bearing'), strength: byId('wind-strength'), trim: byId('trim-value'),
      trimBar: byId('trim-bar'), point: byId('point-of-sail'), needle: byId('wind-needle'),
      gunner: byId('crew-gunners'), sailor: byId('crew-sailors'), trader: byId('crew-traders'),
      crewTotal: byId('crew-total'), holdMass: byId('hold-mass'), powder: byId('powder-count'),
      massBar: byId('mass-bar'), massHint: byId('mass-hint'),
      enemyRange: byId('enemy-range'), enemyHp: byId('enemy-hp-text'),
      enemyBar: byId('enemy-hp-bar'), enemyReload: byId('enemy-reload'),
      threat: byId('threat-hint'), deed: byId('deed'), log: byId('log'),
      port: byId('port-panel'), result: byId('result'), toast: byId('toast'),
      rKicker: byId('result-kicker'), rTitle: byId('result-title'), rText: byId('result-text'),
      minimap: byId('minimap'),
      rHits: byId('result-hits'), rGold: byId('result-gold'), rTime: byId('result-time'),
    };
    this.logLines = [];
    drawMinimap(this.nodes.minimap, this.chart, { x: 0, y: 0 }, { x: 0, y: 0 });
  }

  formatTime(seconds) {
    const left = Math.max(0, Math.ceil(seconds));
    return `${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}`;
  }

  log(text) {
    this.logLines.unshift(text);
    this.logLines = this.logLines.slice(0, 3);
    this.nodes.log.innerHTML = this.logLines
      .map((line, index) => `<div class="log-line">${index === 0 ? '<em>Ship’s log:</em> ' : ''}${line}</div>`)
      .join('');
  }

  toast(text, seconds = 2.4) {
    this.nodes.toast.textContent = text;
    this.nodes.toast.classList.remove('hidden');
    this.toastTimer = seconds;
  }

  tickToast(dt) {
    if (this.toastTimer <= 0) return;
    this.toastTimer -= dt;
    if (this.toastTimer <= 0) this.nodes.toast.classList.add('hidden');
  }

  showPort(visible) {
    this.nodes.port.classList.toggle('hidden', !visible);
  }

  update(state, dt = 0) {
    const { ship, rival, crew, wind, battery, elapsed, timeLimit, nearPort, portOpen } = state;
    const n = this.nodes;
    n.speed.textContent = ship.speed.toFixed(1);
    n.hull.textContent = `${ship.hull}/${ship.maxHull}`;
    n.hull.className = 'value' + (ship.hull <= 3 ? ' danger' : '');
    n.shot.textContent = String(crew.shot);
    n.gold.textContent = String(crew.gold);
    n.time.textContent = this.formatTime(timeLimit - elapsed);
    n.time.className = 'value' + (timeLimit - elapsed < 25 ? ' danger' : '');
    n.bearing.textContent = wind.bearing();
    n.strength.textContent = wind.description();
    n.trim.textContent = `${Math.round(ship.trim * 100)}%`;
    n.trimBar.style.width = `${Math.round(ship.trim * 100)}%`;
    n.point.textContent = wind.pointOfSail(ship.heading);
    n.needle.style.transform = `translateY(-100%) rotate(${(wind.angle + Math.PI / 2) * 180 / Math.PI}deg)`;
    n.gunner.textContent = String(crew.gunners);
    n.sailor.textContent = String(crew.sailors);
    n.trader.textContent = String(crew.traders);
    n.crewTotal.textContent = `${crew.totalCrew} souls`;
    n.holdMass.textContent = `${crew.crates} crates`;
    n.powder.textContent = String(crew.powder);
    n.massBar.style.width = `${Math.min(100, crew.crates * 10)}%`;
    n.massHint.textContent = crew.crates > 0
      ? `Laden hold: ${Math.round(crew.massDrag() * 100)}% drag. Sell at Brass Quay for speed.`
      : 'Light hold: the hull answers every touch of the helm.';
    const distance = Math.hypot(rival.x - ship.x, rival.y - ship.y);
    n.enemyRange.textContent = `${(distance / 100).toFixed(1)} cables`;
    n.enemyHp.textContent = `${rival.hull} / ${rival.maxHull}`;
    n.enemyBar.style.width = `${Math.max(0, rival.hull / rival.maxHull) * 100}%`;
    n.enemyReload.textContent = state.rivalWarning > 0 ? 'AIMING' : rival.reload > 0 ? `${rival.reload.toFixed(1)}s` : 'Ready';
    n.enemyReload.className = state.rivalWarning > 0 ? 'value danger' : '';
    n.threat.textContent = state.rivalWarning > 0
      ? 'Crimson arc — their broadside is coming. Keep the swell under you.'
      : 'Watch for their crimson warning arc before they fire.';
    n.deed.textContent = nearPort && !portOpen
      ? 'Brass Quay lies alongside. Press E to trade cargo, buy shot and refit.'
      : 'Two coves, one quay and a rival who will not yield. Trade spice for shot; keep the wind on the quarter.';
    n.objective.textContent = rival.sinking
      ? 'The Mantis is going down. Hold the chart and watch her settle.'
      : 'Bring the rival sloop under your guns — three shots to a broadside.';
    drawMinimap(this.nodes.minimap, this.chart, ship, rival);
    this.showPort(portOpen);
    this.tickToast(dt);
  }

  showResult(won, stats) {
    const n = this.nodes;
    n.rKicker.textContent = won ? 'The Mantis strikes her colours' : 'The glass has run out';
    n.rTitle.textContent = won ? 'THE TIDE IS OURS' : 'THE SEA KEEPS ITS DEAD';
    n.rText.textContent = won
      ? 'The red sloop slips beneath the swell. Your hold is heavy, your crew is cheering, and the chart still has a hundred miles of blue.'
      : 'Night came before the broadside found its mark. Brass Quay still has a berth for a ship that wants another try.';
    n.rHits.textContent = String(stats.hits);
    n.rGold.textContent = String(stats.gold);
    n.rTime.textContent = stats.time;
    n.result.classList.remove('hidden');
  }
}

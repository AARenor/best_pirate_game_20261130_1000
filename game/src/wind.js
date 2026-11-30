// Wind is a slow, visible force: it veers, gusts, and decides how fast a hull can move.
// The captain reads it on the brass dial in the sidebar and on the pennant in the world.

import { makeRandom } from './world.js';

const COMPASS = ['N', 'NNE', 'NE', 'ENE', 'E', 'ESE', 'SE', 'SSE',
  'S', 'SSW', 'SW', 'WSW', 'W', 'WNW', 'NW', 'NNW'];

export class WindField {
  constructor(seed = 7) {
    const rng = makeRandom(seed);
    this.angle = -0.58;            // direction the wind blows toward, radians, 0 = east
    this.target = -0.58;
    this.strength = 0.86;
    this.targetStrength = 0.86;
    this.rng = rng;
    this.clock = 0;
    this.nextShift = 17;
  }

  update(dt) {
    this.clock += dt;
    if (this.clock > this.nextShift) {
      this.target += (this.rng() - 0.5) * 0.9;
      this.targetStrength = 0.57 + this.rng() * 0.43;
      this.nextShift = this.clock + 13 + this.rng() * 12;
    }
    this.angle += (this.target - this.angle) * Math.min(1, dt * 0.32);
    this.gust = 0.94 + 0.06 * Math.sin(this.clock * 1.7) + 0.03 * Math.sin(this.clock * 4.3);
    this.strength += (this.targetStrength - this.strength) * Math.min(1, dt * 0.25);
  }

  bearing() {
    const turns = ((this.angle + Math.PI / 2) / (Math.PI * 2)) % 1;
    const index = Math.round((turns < 0 ? turns + 1 : turns) * 16) % 16;
    return COMPASS[index];
  }

  description() {
    if (this.strength > 0.88) return 'fresh';
    if (this.strength > 0.68) return 'steady';
    return 'light';
  }

  // How much of the wind a hull with this heading can turn into forward drive.
  drivingForce(heading, trim) {
    const relative = Math.atan2(Math.sin(this.angle - heading), Math.cos(this.angle - heading));
    const absolute = Math.abs(relative);
    let efficiency;
    if (absolute < 0.52) efficiency = 1 - absolute * 0.35;          // running
    else if (absolute < 1.35) efficiency = 0.82 - (absolute - 0.52) * 0.40; // broad reach
    else efficiency = 0.50 - (absolute - 1.35) * 0.40;              // close-hauled
    return Math.max(0.08, efficiency) * this.strength * this.gust * trim;
  }

  pointOfSail(heading) {
    const relative = Math.abs(Math.atan2(Math.sin(this.angle - heading), Math.cos(this.angle - heading)));
    if (relative < 0.52) return 'Running · wind astern, sails full';
    if (relative < 1.35) return 'Broad reach · drawing cleanly';
    if (relative < 2.25) return 'Close-hauled · sails hard athwart';
    return 'In irons · no wind in the canvas';
  }
}

import {
  ALIGN_TOLERANCE,
  BAND_PIN_CENTER,
  BAND_PIN_SPREAD,
  BAND_TARGET_ANGLES,
  BAND_Y,
  MOTION,
} from './config.js';

function wrapAngle(angle) {
  let result = angle;
  while (result > Math.PI) result -= Math.PI * 2;
  while (result < -Math.PI) result += Math.PI * 2;
  return result;
}

function angleDistance(first, second) {
  return Math.abs(wrapAngle(first - second));
}

function startingAngles() {
  return [0.18, -0.48, 1.24];
}

export class Cylinder {
  constructor(shot = 'start') {
    this.selected = 0;
    this.pendingAlignments = [];
    this.reset(shot);
  }

  reset(shot = 'start') {
    const angles = startingAngles();
    this.selected = 0;
    this.pendingAlignments.length = 0;
    this.bands = BAND_TARGET_ANGLES.map((target, index) => ({
      index,
      target,
      angle: angles[index],
      desiredAngle: angles[index],
      velocity: 0,
      aligned: false,
      glow: 0,
    }));
    if (shot === 'play') {
      this.alignBand(0, false);
      this.selected = 1;
    }
    if (shot === 'dusk' || shot === 'breath') this.bands.forEach((_, index) => this.alignBand(index, false));
  }

  alignBand(index, announce = true) {
    const band = this.bands[index];
    if (!band || band.aligned) return false;
    band.angle = band.target;
    band.desiredAngle = band.target;
    band.velocity = 0;
    band.aligned = true;
    band.glow = 1;
    if (announce) this.pendingAlignments.push(index);
    return true;
  }

  select(index) {
    if (index < 0 || index >= this.bands.length) return;
    this.selected = index;
  }

  selectNext() {
    let next = this.selected;
    for (let count = 0; count < this.bands.length; count += 1) {
      next = (next + 1) % this.bands.length;
      if (!this.bands[next].aligned) {
        this.selected = next;
        return;
      }
    }
    this.selected = (this.selected + 1) % this.bands.length;
  }

  drag(deltaX) {
    const band = this.bands[this.selected];
    if (!band || band.aligned) return;
    band.desiredAngle = wrapAngle(band.desiredAngle + Math.max(-160, Math.min(160, deltaX)) * MOTION.dragScale);
  }

  nudge(direction) {
    const band = this.bands[this.selected];
    if (!band || band.aligned) return;
    band.desiredAngle = wrapAngle(band.desiredAngle + direction * MOTION.keyScale);
  }

  update(deltaSeconds) {
    this.bands.forEach((band) => {
      if (band.aligned) {
        band.glow = Math.max(0.2, band.glow - deltaSeconds * 0.18);
        return;
      }
      const distance = wrapAngle(band.desiredAngle - band.angle);
      const movement = distance * (1 - Math.exp(-MOTION.turnDamping * deltaSeconds));
      band.angle = wrapAngle(band.angle + movement);
      band.velocity = deltaSeconds > 0 ? movement / deltaSeconds : 0;
      this.checkAlignment(band);
    });
  }

  checkAlignment(band) {
    if (!band.aligned && angleDistance(band.angle, band.target) <= ALIGN_TOLERANCE && Math.abs(band.velocity) < 0.25) {
      this.alignBand(band.index);
    }
  }

  takeAlignments() {
    const alignments = this.pendingAlignments.slice();
    this.pendingAlignments.length = 0;
    return alignments;
  }

  bandAt(y, height = 800) {
    const scale = height / 800;
    const logicalY = y / scale;
    let closest = -1;
    let distance = 34;
    BAND_Y.forEach((bandY, index) => {
      const candidate = Math.abs(logicalY - bandY);
      if (candidate < distance) {
        distance = candidate;
        closest = index;
      }
    });
    return closest;
  }

  pinX(index) {
    const band = this.bands[index];
    return BAND_PIN_CENTER + Math.sin(band.angle) * BAND_PIN_SPREAD;
  }

  isComplete() {
    return this.bands.every((band) => band.aligned);
  }

  alignedCount() {
    return this.bands.filter((band) => band.aligned).length;
  }
}

import { BREATH_COUNT, BREATH_IN_MS, BREATH_OUT_MS } from './config.js';

export class BreathCue {
  constructor() {
    this.elapsed = 0;
  }

  reset() {
    this.elapsed = 0;
  }

  update(deltaMs) {
    this.elapsed = Math.min(this.totalMs, this.elapsed + Math.max(0, deltaMs));
  }

  get totalMs() {
    return BREATH_COUNT * (BREATH_IN_MS + BREATH_OUT_MS);
  }

  get finished() {
    return this.elapsed >= this.totalMs;
  }

  state() {
    const cycleMs = BREATH_IN_MS + BREATH_OUT_MS;
    const cycle = Math.min(BREATH_COUNT - 1, Math.floor(this.elapsed / cycleMs));
    const inCycle = this.elapsed - cycle * cycleMs;
    const breathingIn = inCycle < BREATH_IN_MS;
    const progress = breathingIn ? inCycle / BREATH_IN_MS : (inCycle - BREATH_IN_MS) / BREATH_OUT_MS;
    const eased = breathingIn ? progress * progress * (3 - 2 * progress) : 1 - progress * progress * (3 - 2 * progress);
    return { cycle, breathingIn, progress: eased, label: breathingIn ? 'breathe in…' : 'breathe out…' };
  }
}

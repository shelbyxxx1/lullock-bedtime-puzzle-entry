const SHOTS = Object.freeze({
  start: { name: 'start', stage: 'play', dimStep: 0, seed: 1, phaseTime: 0 },
  play: { name: 'play', stage: 'play', dimStep: 1, seed: 1, phaseTime: 0 },
  dusk: { name: 'dusk', stage: 'lullaby', dimStep: 3, seed: 1, phaseTime: 2450 },
  breath: { name: 'breath', stage: 'breath', dimStep: 3, seed: 1, phaseTime: 0, breathTime: 2600 },
});

export function readShot(search = window.location.search) {
  const value = new URLSearchParams(search).get('shot');
  return SHOTS[value] ?? null;
}

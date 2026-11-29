export const DESIGN_WIDTH = 1280;
export const DESIGN_HEIGHT = 800;

export const PALETTE = Object.freeze({
  night: '#090d1d',
  deepIndigo: '#1c243c',
  indigo: '#303c58',
  moon: '#e8d8b6',
  room: '#5f4948',
  roomLight: '#ac7d5c',
  wood: '#73503c',
  woodLight: '#b18358',
  woodDark: '#302a2b',
  brass: '#aa8751',
  brassLight: '#e5c887',
  brassDark: '#5e503a',
  cream: '#f0e3c9',
  soft: '#c1b29a',
  shadow: '#100f19',
});

export const DIM_STEPS = Object.freeze([0, 0.18, 0.36, 0.55]);
export const BAND_Y = Object.freeze([399, 466, 533]);
export const BAND_TARGET_ANGLES = Object.freeze([-0.75, 0.06, 0.76]);
export const BAND_PIN_CENTER = 700;
export const BAND_PIN_SPREAD = 112;
export const BAND_TARGET_X = Object.freeze(BAND_TARGET_ANGLES.map((angle) => BAND_PIN_CENTER + Math.sin(angle) * BAND_PIN_SPREAD));
export const ALIGN_TOLERANCE = 0.09;
export const LULLABY_MS = 4700;
export const BREATH_IN_MS = 5000;
export const BREATH_OUT_MS = 5000;
export const BREATH_COUNT = 4;
export const REST_DELAY_MS = 800;
export const HUM_VOLUME = 0.035;
export const DIM_FADE_SECONDS = 2.6;
export const NIGHT_DIM = 0.93;

export const MOTION = Object.freeze({
  dragScale: 0.00072,
  keyScale: 0.048,
  turnDamping: 4.2,
});

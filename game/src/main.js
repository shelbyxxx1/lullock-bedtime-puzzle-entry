import { BreathCue } from './breath.js';
import { DIM_FADE_SECONDS, DIM_STEPS, LULLABY_MS, NIGHT_DIM } from './config.js';
import { isSoundEnabled, playLullaby, playPluck, resetAudioCue, setHumStep, setSoundEnabled, startAudio } from './audio.js';
import { Cylinder } from './cylinder.js';
import { installInput } from './input.js';
import { makeMotes } from './random.js';
import { render } from './render.js';
import { readShot } from './shots.js';

const canvas = document.querySelector('#lullock');
const context = canvas.getContext('2d');
const soundButton = document.querySelector('#sound-toggle');
const rewindButton = document.querySelector('#rewind');
const status = document.querySelector('#status');
const shot = readShot();
document.body.classList.toggle('preview', Boolean(shot));
const motes = makeMotes(1, 24);
const cylinder = new Cylinder(shot?.name ?? 'start');
const breath = new BreathCue();
breath.elapsed = shot?.breathTime ?? 0;

let phase = shot?.stage ?? 'play';
let phaseTime = shot?.phaseTime ?? 0;
let dimStep = shot?.dimStep ?? 0;
let dim = phase === 'breath' ? NIGHT_DIM : DIM_STEPS[dimStep];
let lid = shot?.stage === 'lullaby' ? 0.52 : shot?.stage === 'breath' ? 1 : 0;
let lastFrame = performance.now();
let elapsed = 0;
let shotPreview = Boolean(shot);
let previousStatus = '';

function resize() {
  const deviceScale = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = Math.max(1, Math.floor(window.innerWidth * deviceScale));
  canvas.height = Math.max(1, Math.floor(window.innerHeight * deviceScale));
}

function beginGesture() {
  startAudio();
  setHumStep(dimStep);
}

function toggleSound() {
  setSoundEnabled(!isSoundEnabled());
  if (isSoundEnabled()) beginGesture();
  soundButton.textContent = isSoundEnabled() ? 'sound on' : 'sound off';
  soundButton.setAttribute('aria-pressed', String(isSoundEnabled()));
  soundButton.setAttribute('aria-label', isSoundEnabled() ? 'Turn sound off' : 'Turn sound on');
}

function handleAlignments() {
  cylinder.takeAlignments().forEach((index) => {
    dimStep = cylinder.alignedCount();
    setHumStep(dimStep);
    playPluck(index);
  });
  if (cylinder.isComplete() && phase === 'play') {
    phase = 'lullaby';
    phaseTime = 0;
    playLullaby();
  }
}

function reset() {
  cylinder.reset();
  breath.reset();
  phase = 'play';
  phaseTime = 0;
  dimStep = 0;
  shotPreview = false;
  document.body.classList.remove('preview');
  resetAudioCue();
  beginGesture();
  canvas.focus({ preventScroll: true });
}

installInput(canvas, cylinder, {
  onGesture: beginGesture,
  canTurn: () => phase === 'play' && !shotPreview,
  onRestart: reset,
  onSoundToggle: toggleSound,
});

soundButton.addEventListener('click', toggleSound);
rewindButton.addEventListener('click', reset);
window.addEventListener('resize', resize);
resize();

function updateStatus() {
  const message = phase === 'play'
    ? `${cylinder.alignedCount()} of three bands resting. Band ${cylinder.selected + 1} selected.`
    : phase === 'lullaby' ? 'All three bands resting. The lullaby is playing.'
      : phase === 'breath' ? `${breath.state().label} Breath ${breath.state().cycle + 1} of four.` : 'Goodnight.';
  if (message !== previousStatus) {
    status.textContent = message;
    previousStatus = message;
  }
  canvas.dataset.phase = phase;
  canvas.dataset.aligned = String(cylinder.alignedCount());
  canvas.dataset.selected = String(cylinder.selected + 1);
  document.body.classList.toggle('resting', phase === 'breath' || phase === 'rest');
}

function frame(now) {
  const deltaMs = Math.min(80, Math.max(0, now - lastFrame));
  const deltaSeconds = deltaMs / 1000;
  lastFrame = now;
  elapsed += deltaSeconds;
  if (!shotPreview) {
    if (phase === 'play') {
      cylinder.update(deltaSeconds);
      handleAlignments();
    } else if (phase === 'lullaby') {
      phaseTime += deltaMs;
      const progress = Math.min(1, phaseTime / LULLABY_MS);
      lid = progress * progress * (3 - 2 * progress);
      if (progress === 1) {
        phase = 'breath';
        phaseTime = 0;
        breath.reset();
      }
    } else if (phase === 'breath') {
      breath.update(deltaMs);
      if (breath.finished) {
        phase = 'rest';
        phaseTime = 0;
      }
    } else {
      phaseTime += deltaMs;
    }
    if (phase === 'play') lid += (0 - lid) * (1 - Math.exp(-deltaSeconds * 1.8));
    const targetDim = phase === 'breath' || phase === 'rest' ? NIGHT_DIM : DIM_STEPS[dimStep];
    dim += (targetDim - dim) * (1 - Math.exp(-deltaSeconds * 3 / DIM_FADE_SECONDS));
  }
  updateStatus();
  render(context, canvas.width, canvas.height, {
    cylinder,
    phase,
    phaseTime,
    dim,
    dimStep,
    lid,
    breath,
    preview: shotPreview,
    time: { seconds: shotPreview ? 12 : elapsed, motes },
  });
  requestAnimationFrame(frame);
}

document.addEventListener('visibilitychange', () => { lastFrame = performance.now(); });
requestAnimationFrame(frame);

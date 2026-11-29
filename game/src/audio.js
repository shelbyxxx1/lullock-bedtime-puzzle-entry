import { HUM_VOLUME } from './config.js';

let context = null;
let master = null;
let humGain = null;
let enabled = true;
let humStep = 0;
let lullabyStarted = false;
const voices = new Set();

function fade(parameter, value, seconds) {
  if (!context || !parameter) return;
  const now = context.currentTime;
  parameter.cancelAndHoldAtTime(now);
  parameter.setTargetAtTime(value, now, seconds / 3);
}

export function startAudio() {
  if (!enabled) return;
  try {
    if (!context) {
      const AudioContextClass = window.AudioContext || window.webkitAudioContext;
      if (!AudioContextClass) return;
      context = new AudioContextClass();
      master = context.createGain();
      master.gain.value = 0;
      master.connect(context.destination);
      humGain = context.createGain();
      humGain.gain.value = 0;
      humGain.connect(master);
      const oscillator = context.createOscillator();
      oscillator.type = 'sine';
      oscillator.frequency.value = 108;
      oscillator.connect(humGain);
      oscillator.start();
    }
    context.resume().catch(() => {});
    fade(master.gain, 0.28, 1.5);
    setHumStep(humStep);
  } catch {
    context = null;
    master = null;
    humGain = null;
  }
}

export function setSoundEnabled(value) {
  enabled = value;
  if (master) fade(master.gain, enabled ? 0.28 : 0, 1.2);
}

export function isSoundEnabled() {
  return enabled;
}

export function setHumStep(step) {
  humStep = step;
  if (humGain) fade(humGain.gain, HUM_VOLUME * Math.max(0, 1 - step / 3), 2.4);
}

function note(frequency, delay, volume, duration) {
  if (!context || !master || !enabled) return;
  const oscillator = context.createOscillator();
  const gain = context.createGain();
  const at = context.currentTime + delay;
  const voice = { oscillator, gain };
  oscillator.type = 'sine';
  oscillator.frequency.setValueAtTime(frequency, at);
  gain.gain.setValueAtTime(0.00001, at);
  gain.gain.exponentialRampToValueAtTime(volume, at + 0.045);
  gain.gain.exponentialRampToValueAtTime(0.00001, at + duration);
  oscillator.connect(gain);
  gain.connect(master);
  oscillator.onended = () => {
    oscillator.disconnect();
    gain.disconnect();
    voices.delete(voice);
  };
  voices.add(voice);
  oscillator.start(at);
  oscillator.stop(at + duration + 0.1);
}

export function playPluck(index = 0) {
  note([392, 440, 494][index], 0, 0.075, 1.65);
}

export function playLullaby() {
  if (lullabyStarted) return;
  lullabyStarted = true;
  [261.63, 329.63, 392, 329.63, 293.66, 349.23, 440, 392].forEach((frequency, index) => {
    note(frequency, 0.36 + index * 0.46, 0.05 - index * 0.002, 1.35);
  });
  setHumStep(3);
}

export function resetAudioCue() {
  lullabyStarted = false;
  for (const voice of voices) {
    fade(voice.gain.gain, 0.00001, 0.7);
    voice.oscillator.stop(context.currentTime + 0.75);
  }
  setHumStep(0);
}

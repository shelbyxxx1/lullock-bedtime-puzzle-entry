import assert from 'node:assert/strict';
import test from 'node:test';
import { BreathCue } from '../game/src/breath.js';
import { BAND_TARGET_ANGLES, MOTION } from '../game/src/config.js';
import { Cylinder } from '../game/src/cylinder.js';
import { makeMotes, seededRandom } from '../game/src/random.js';
import { readShot } from '../game/src/shots.js';

function settle(cylinder, seconds = 2, framesPerSecond = 60) {
  for (let frame = 0; frame < seconds * framesPerSecond; frame += 1) cylinder.update(1 / framesPerSecond);
}

test('seed 1 reproduces the same motes without global randomness', () => {
  assert.deepEqual(makeMotes(1), makeMotes(1));
  assert.notDeepEqual(makeMotes(1), makeMotes(2));
  const random = seededRandom(1);
  for (let index = 0; index < 100; index += 1) assert.ok(random() >= 0 && random() < 1);
});

test('three initially misaligned bands turn slowly and lock permanently', () => {
  const cylinder = new Cylinder();
  assert.equal(cylinder.alignedCount(), 0);
  const turns = [[0, -1, 20], [1, 1, 11], [2, -1, 10]];
  for (const [index, direction, count] of turns) {
    cylinder.select(index);
    for (let step = 0; step < count; step += 1) cylinder.nudge(direction);
    settle(cylinder);
    assert.equal(cylinder.bands[index].aligned, true, `band ${index + 1}`);
    assert.equal(cylinder.bands[index].angle, BAND_TARGET_ANGLES[index]);
    assert.deepEqual(cylinder.takeAlignments(), [index]);
    cylinder.drag(100);
    cylinder.nudge(1);
    settle(cylinder);
    assert.equal(cylinder.bands[index].angle, BAND_TARGET_ANGLES[index]);
    assert.deepEqual(cylinder.takeAlignments(), []);
  }
  assert.equal(cylinder.isComplete(), true);
});

test('drag damping is unhurried and independent of frame rate', () => {
  const first = new Cylinder();
  const second = new Cylinder();
  first.drag(100);
  second.drag(100);
  assert.equal(first.bands[0].angle, 0.18);
  first.update(1 / 60);
  assert.ok(first.bands[0].angle - 0.18 < 0.01);
  first.reset();
  first.drag(100);
  settle(first, 1, 60);
  settle(second, 1, 120);
  assert.ok(Math.abs(first.bands[0].angle - second.bands[0].angle) < 0.000001);
  const drag = new Cylinder();
  for (let step = 0; step < 10; step += 1) drag.drag(100);
  assert.ok(drag.bands[0].desiredAngle - 0.18 < 0.8);
  assert.equal(MOTION.dragScale, 0.00072);
});

test('Tab selection skips resting bands and reset reuses the bound cylinder', () => {
  const cylinder = new Cylinder('play');
  assert.equal(cylinder.selected, 1);
  cylinder.selectNext();
  assert.equal(cylinder.selected, 2);
  cylinder.selectNext();
  assert.equal(cylinder.selected, 1);
  cylinder.reset();
  assert.equal(cylinder.alignedCount(), 0);
  assert.equal(cylinder.selected, 0);
  assert.equal(cylinder.bandAt(399), 0);
  assert.equal(cylinder.bandAt(466), 1);
  assert.equal(cylinder.bandAt(533), 2);
  assert.equal(cylinder.bandAt(100), -1);
});

test('four complete breaths are five seconds in and five seconds out', () => {
  const breath = new BreathCue();
  for (let cycle = 0; cycle < 4; cycle += 1) {
    assert.equal(breath.state().cycle, cycle);
    assert.equal(breath.state().label, 'breathe in…');
    breath.update(4999);
    assert.equal(breath.state().breathingIn, true);
    breath.update(1);
    assert.equal(breath.state().label, 'breathe out…');
    breath.update(4999);
    assert.equal(breath.state().breathingIn, false);
    assert.equal(breath.finished, false);
    breath.update(1);
  }
  assert.equal(breath.elapsed, 40000);
  assert.equal(breath.finished, true);
  breath.update(1000);
  assert.equal(breath.elapsed, 40000);
  assert.equal(breath.state().progress, 0);
  breath.reset();
  assert.equal(breath.elapsed, 0);
});

test('the four shot states have fixed seed, stage, and alignment', () => {
  for (const [name, count, stage] of [['start', 0, 'play'], ['play', 1, 'play'], ['dusk', 3, 'lullaby'], ['breath', 3, 'breath']]) {
    const shot = readShot(`?shot=${name}&seed=999`);
    assert.equal(shot.seed, 1);
    assert.equal(shot.stage, stage);
    assert.equal(new Cylinder(shot.name).alignedCount(), count);
  }
  assert.equal(readShot('?shot=unknown'), null);
});

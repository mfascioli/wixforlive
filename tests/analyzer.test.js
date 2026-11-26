'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const {
  Analyzer,
  bandPosition,
  dbToLevel,
} = require('../device/node/analyzer');
const { BAND_NAMES } = require('../device/node/bands');

test('a linear amplitude becomes a dB level', () => {
  assert.equal(dbToLevel(0), 0);
  assert.equal(dbToLevel(1), 1);
  assert.equal(dbToLevel(-1), 0);
  assert.equal(dbToLevel(NaN), 0);
  assert.ok(Math.abs(dbToLevel(0.5) - 0.8746) < 0.001);
  assert.ok(dbToLevel(0.004) < 0.01);
});

test('band positions run from zero to one on a log scale', () => {
  assert.equal(bandPosition(0), 0);
  assert.equal(bandPosition(BAND_NAMES.length - 1), 1);
  const positions = BAND_NAMES.map((_, index) => bandPosition(index));
  for (let index = 1; index < positions.length; index += 1) {
    assert.ok(positions[index] > positions[index - 1]);
  }
});

test('silence produces an empty frame', () => {
  const analyzer = new Analyzer();
  const frame = analyzer.frame(0);
  assert.equal(frame.level, 0);
  assert.equal(frame.centroid, 0);
  assert.equal(frame.beat, 0);
  assert.deepEqual(Object.keys(frame.bands), BAND_NAMES);
  assert.ok(BAND_NAMES.every((name) => frame.bands[name] === 0));
});

test('the auto-gain lifts a quiet signal to full scale', () => {
  const analyzer = new Analyzer();
  analyzer.push([0.02, 0, 0, 0, 0, 0]);
  const frame = analyzer.frame(0);
  assert.ok(frame.bands.sub > 0.9, `sub was ${frame.bands.sub}`);
  assert.equal(frame.level, frame.bands.sub);
});

test('the attack is fast and the release follows the fade', () => {
  const analyzer = new Analyzer({ release: 250 });
  analyzer.push([1, 0, 0, 0, 0, 0]);
  assert.equal(analyzer.frame(0).bands.sub, 1);
  analyzer.push([0, 0, 0, 0, 0, 0]);
  const values = [];
  let time = 0;
  for (let step = 0; step < 20; step += 1) {
    time += 100;
    values.push(analyzer.frame(time).bands.sub);
  }
  assert.ok(values[0] > 0.5, `100 ms after the sound stopped: ${values[0]}`);
  assert.ok(values.at(-1) < 0.01, `2 s after the sound stopped: ${values.at(-1)}`);
});

test('a longer fade releases more slowly', () => {
  const fast = new Analyzer({ release: 100 });
  const slow = new Analyzer({ release: 1000 });
  for (const analyzer of [fast, slow]) {
    analyzer.push([1, 0, 0, 0, 0, 0]);
    analyzer.frame(0);
    analyzer.push([0, 0, 0, 0, 0, 0]);
  }
  assert.ok(fast.frame(200).bands.sub < slow.frame(200).bands.sub);
});

test('the centroid follows where the energy sits', () => {
  const low = new Analyzer();
  low.push([1, 0, 0, 0, 0, 0]);
  assert.equal(low.frame(0).centroid, 0);

  const high = new Analyzer();
  high.push([0, 0, 0, 0, 0, 1]);
  assert.equal(high.frame(0).centroid, 1);

  const both = new Analyzer();
  both.push([1, 0, 0, 0, 0, 1]);
  assert.ok(Math.abs(both.frame(0).centroid - 0.5) < 0.001);
});

test('a beat decays in about 120 ms', () => {
  const analyzer = new Analyzer();
  analyzer.onset(0.8);
  assert.equal(analyzer.frame(0).beat, 0.8);
  const after = analyzer.frame(120).beat;
  assert.ok(after > 0.25 && after < 0.35, `after was ${after}`);
  let beat = after;
  for (let time = 220; time <= 1200; time += 100) beat = analyzer.frame(time).beat;
  assert.equal(beat, 0);
});

test('an onset never lowers a running flash', () => {
  const analyzer = new Analyzer();
  analyzer.onset(0.9);
  analyzer.onset(0.2);
  assert.equal(analyzer.frame(0).beat, 0.9);
});

test('bad samples are silence, not NaN', () => {
  const analyzer = new Analyzer();
  analyzer.push(['x', NaN, -1, undefined, null, 0.5]);
  const frame = analyzer.frame(0);
  assert.ok(BAND_NAMES.every((name) => Number.isFinite(frame.bands[name])));
  assert.equal(frame.bands.sub, 0);
  assert.equal(frame.bands.bass, 0);
  assert.ok(frame.bands.air > 0.9, `air was ${frame.bands.air}`);
});

test('the release is clamped to the parameter range', () => {
  const analyzer = new Analyzer();
  analyzer.setRelease(1);
  assert.equal(analyzer.release, 0.02);
  analyzer.setRelease(99999);
  assert.equal(analyzer.release, 2);
});

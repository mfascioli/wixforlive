'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const {
  hexToRgb,
  rgbToHex,
  hsvToRgb,
  whiteLedParams,
  pilotRgb,
  bandColor,
} = require('../device/node/color');

test('hex colors round trip', () => {
  assert.deepEqual(hexToRgb('#ff8800'), [255, 136, 0]);
  assert.deepEqual(hexToRgb('ff8800'), [255, 136, 0]);
  assert.deepEqual(hexToRgb('#f80'), [255, 136, 0]);
  assert.equal(rgbToHex([255, 136, 0]), '#ff8800');
  assert.equal(rgbToHex([300, -4, 12.6]), '#ff000d');
});

test('a malformed hex color is rejected', () => {
  assert.throws(() => hexToRgb('#ff88'), /hex color/);
  assert.throws(() => hexToRgb('nope!!'), /hex color/);
});

test('hsv produces the primaries', () => {
  assert.deepEqual(hsvToRgb(0, 1, 1), [255, 0, 0]);
  assert.deepEqual(hsvToRgb(1 / 3, 1, 1), [0, 255, 0]);
  assert.deepEqual(hsvToRgb(2 / 3, 1, 1), [0, 0, 255]);
  assert.deepEqual(hsvToRgb(0, 0, 1), [255, 255, 255]);
});

test('white LEDs take the grey part of the color', () => {
  const params = whiteLedParams({ r: 10, g: 60, b: 30, dimming: 50, state: true });
  assert.deepEqual(params, { r: 0, g: 50, b: 20, c: 10, w: 10, dimming: 50, state: true });
});

test('white LEDs leave params without RGB alone', () => {
  const params = whiteLedParams({ temp: 3000, dimming: 40 });
  assert.deepEqual(params, { temp: 3000, dimming: 40 });
  assert.notEqual(params, whiteLedParams({ temp: 3000 }));
});

test('pilot RGB folds the white channels back', () => {
  assert.deepEqual(pilotRgb({ r: 0, g: 0, b: 0, c: 40, w: 40 }), [40, 40, 40]);
  assert.deepEqual(pilotRgb({ r: 10, g: 20, b: 30 }), [10, 20, 30]);
  assert.equal(pilotRgb({ g: 20 }), null);
  assert.deepEqual(pilotRgb({ r: 0, g: 0, b: 0, c: -5, w: 999 }), [255, 255, 255]);
});

test('the spectrum palette is warm low and cool high', () => {
  const bass = bandColor(0, 'bass');
  const treble = bandColor(0, 'treble');
  assert.ok(bass[0] > bass[2], 'bass leans red');
  assert.ok(treble[2] > treble[0], 'treble leans blue');
});

test('mono uses the hue dial', () => {
  assert.deepEqual(bandColor(1, 'bass', 0), [255, 0, 0]);
  assert.deepEqual(bandColor(1, 'treble', 120), [0, 255, 0]);
});

test('an unknown palette name falls back to spectrum', () => {
  assert.deepEqual(bandColor('nope', 'mid'), bandColor(0, 'mid'));
  assert.deepEqual(bandColor(99, 'mid'), bandColor(2, 'mid'));
});

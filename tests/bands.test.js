'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const {
  BANDS,
  BAND_NAMES,
  PRESET,
  ZONES,
  ZONE_LABELS,
} = require('../device/node/bands');

test('the bands run low to high with one name each', () => {
  assert.deepEqual(BAND_NAMES, ['sub', 'bass', 'low', 'mid', 'high', 'air']);
  for (let index = 1; index < BANDS.length; index += 1) {
    assert.ok(BANDS[index].hz > BANDS[index - 1].hz);
  }
});

test('every zone has a capitalised label', () => {
  assert.deepEqual(ZONES, ['auto', 'off', ...BAND_NAMES, 'mix']);
  for (const zone of ZONES) {
    assert.equal(ZONE_LABELS[zone], zone.charAt(0).toUpperCase() + zone.slice(1));
  }
  assert.equal(Object.keys(ZONE_LABELS).length, ZONES.length);
});

test('the preset only uses real bands', () => {
  assert.ok(PRESET.length > 0);
  for (const band of PRESET) assert.ok(BAND_NAMES.includes(band));
});

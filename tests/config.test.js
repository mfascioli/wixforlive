'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const {
  configPath,
  normalize,
  loadConfig,
  saveConfig,
} = require('../device/node/config');

test('the config path can be overridden', () => {
  assert.equal(configPath({ WIXFORLIVE_CONFIG: 'C:/tmp/x.json' }), 'C:/tmp/x.json');
  assert.match(configPath({}), /wixforlive\.json$/);
});

test('bulbs are validated, deduped and capped', () => {
  const config = normalize({
    bulbs: [
      { ip: '192.168.1.5', name: 'Left', mac: 'AA:BB:CC:DD:EE:FF' },
      { ip: '192.168.1.5', name: 'Duplicate' },
      { ip: 'not-an-ip' },
      '192.168.1.6',
      { ip: '192.168.1.7', name: 'x'.repeat(80), mac: 'nope' },
    ],
  });
  assert.deepEqual(
    config.bulbs.map((bulb) => bulb.ip),
    ['192.168.1.5', '192.168.1.6', '192.168.1.7'],
  );
  assert.equal(config.bulbs[0].name, 'Left');
  assert.equal(config.bulbs[0].mac, 'aa:bb:cc:dd:ee:ff');
  assert.equal(config.bulbs[1].mac, '');
  assert.equal(config.bulbs[2].name.length, 40);
});

test('zones are kept only for known band names', () => {
  const config = normalize({
    zones: {
      'aa:bb:cc:dd:ee:ff': 'air',
      '192.168.1.6': 'mix',
      '192.168.1.7': 'auto',
      '192.168.1.8': 'nope',
      '192.168.1.9': 3,
    },
  });
  assert.deepEqual(config.zones, {
    'aa:bb:cc:dd:ee:ff': 'air',
    '192.168.1.6': 'mix',
  });
});

test('params are clamped to their ranges', () => {
  const config = normalize({
    params: { brightness: 500, fade: -3, palette: 9, on: 0, nope: 1 },
  });
  assert.equal(config.params.brightness, 100);
  assert.equal(config.params.fade, 20);
  assert.equal(config.params.palette, 3);
  assert.equal(config.params.on, 0);
  assert.equal('nope' in config.params, false);
});

test('a broken file falls back to the defaults', () => {
  const file = path.join(os.tmpdir(), `wixforlive-broken-${process.pid}.json`);
  fs.writeFileSync(file, '{not json', 'utf8');
  const config = loadConfig(file);
  assert.equal(config.params.brightness, 100);
  assert.deepEqual(config.bulbs, []);
  fs.rmSync(file, { force: true });
});

test('save and load round trip', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'wixforlive-'));
  const file = path.join(dir, 'config.json');
  const saved = saveConfig(
    {
      bulbs: [{ ip: '192.168.1.5', name: 'Left', mac: 'aa:bb:cc:dd:ee:ff' }],
      zones: { 'aa:bb:cc:dd:ee:ff': 'air' },
      params: { brightness: 40 },
    },
    file,
  );
  assert.equal(saved, file);
  const loaded = loadConfig(file);
  assert.deepEqual(loaded.bulbs, [
    { ip: '192.168.1.5', mac: 'aa:bb:cc:dd:ee:ff', name: 'Left' },
  ]);
  assert.deepEqual(loaded.zones, { 'aa:bb:cc:dd:ee:ff': 'air' });
  assert.equal(loaded.params.brightness, 40);
  assert.equal(loaded.params.reaction, 100);
  fs.rmSync(dir, { recursive: true, force: true });
});

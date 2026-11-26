'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { Engine, presetFor } = require('../device/node/engine');
const { bandColor } = require('../device/node/color');
const { BAND_NAMES } = require('../device/node/bands');

function fakeClient() {
  return {
    calls: [],
    packets: 0,
    whiteLeds: false,
    setColor(ip, rgb, dimming) {
      this.calls.push({ kind: 'color', ip, rgb, dimming });
      this.packets += 1;
      return Promise.resolve(true);
    },
    setPower(ip, on) {
      this.calls.push({ kind: 'power', ip, on });
      return Promise.resolve(true);
    },
  };
}

function makeEngine({ bulbs = ['192.168.1.1', '192.168.1.2', '192.168.1.3'] } = {}) {
  const client = fakeClient();
  const engine = new Engine({ client });
  engine.setBulbs(bulbs.map((bulb) => (typeof bulb === 'string' ? { ip: bulb } : bulb)));
  return { client, engine };
}

function frame(bands = {}, extra = {}) {
  const levels = Object.fromEntries(BAND_NAMES.map((name) => [name, 0]));
  return { bands: { ...levels, ...bands }, ...extra };
}

test('the preset walks bass, mid, high and repeats', () => {
  assert.deepEqual([0, 1, 2, 3].map((index) => presetFor(index, 0)), [
    'bass',
    'mid',
    'high',
    'bass',
  ]);
  assert.deepEqual([0, 1, 2].map((index) => presetFor(index, 1)), ['high', 'mid', 'bass']);
});

test('silence sits on the floor and full level reaches the top', () => {
  const { engine } = makeEngine();
  engine.setParam('floor', 0);
  assert.equal(engine.target(0).dimming, 0);
  engine.setFrame(frame({ bass: 1 }));
  assert.equal(engine.target(0).dimming, 100);
});

test('the floor keeps a dim glow when a band is silent', () => {
  const { engine } = makeEngine();
  engine.setParam('floor', 8);
  assert.equal(engine.target(0).dimming, 8);
});

test('reaction scales the response and can mute it', () => {
  const { engine } = makeEngine();
  engine.setParam('floor', 0);
  engine.setParam('reaction', 0);
  engine.setFrame(frame({ bass: 1 }));
  assert.equal(engine.target(0).dimming, 0);
  engine.setParam('reaction', 50);
  assert.equal(engine.target(0).dimming, 50);
});

test('brightness scales the whole output', () => {
  const { engine } = makeEngine();
  engine.setParam('floor', 0);
  engine.setParam('brightness', 50);
  engine.setFrame(frame({ bass: 1 }));
  assert.equal(engine.target(0).dimming, 50);
});

test('a beat adds a flash on top of the frame', () => {
  const { engine } = makeEngine();
  engine.setParam('floor', 0);
  engine.setParam('brightness', 50);
  engine.setFrame(frame({ bass: 1 }, { beat: 1 }));
  assert.equal(engine.target(0).dimming, 50 + 17.5);
});

test('each bulb gets its band color', () => {
  const { engine } = makeEngine();
  assert.deepEqual(engine.target(0).rgb, bandColor(0, 'bass'));
  assert.deepEqual(engine.target(1).rgb, bandColor(0, 'mid'));
  assert.deepEqual(engine.target(2).rgb, bandColor(0, 'high'));
});

test('reverse order swaps the outer bands', () => {
  const { engine } = makeEngine();
  engine.setParam('bands', 1);
  assert.deepEqual(engine.target(0).rgb, bandColor(0, 'high'));
  assert.deepEqual(engine.target(2).rgb, bandColor(0, 'bass'));
});

test('global mode gives every bulb the loudest band', () => {
  const { engine } = makeEngine();
  engine.setParam('bands', 2);
  engine.setParam('floor', 0);
  engine.setFrame(frame({ mid: 1 }, { level: 1 }));
  assert.equal(engine.target(0).dimming, 100);
  assert.deepEqual(engine.target(0).rgb, bandColor('mono', null, 42));
  assert.deepEqual(engine.target(2).rgb, engine.target(0).rgb);
});

test('a zone overrides the preset for one bulb', () => {
  const { engine } = makeEngine();
  engine.setParam('floor', 0);
  assert.equal(engine.setZone(1, 'air'), true);
  assert.equal(engine.zoneFor(0), 'air');
  engine.setFrame(frame({ air: 1 }));
  assert.equal(engine.target(0).dimming, 100);
  assert.deepEqual(engine.target(0).rgb, bandColor(0, 'air'));
  assert.equal(engine.target(1).dimming, 0);
});

test('a zone follows the MAC across a new IP', () => {
  const { engine } = makeEngine({ bulbs: [{ ip: '192.168.1.10', mac: 'aa:bb:cc:dd:ee:ff' }] });
  engine.setZone(1, 'mid');
  engine.setBulbs([{ ip: '192.168.1.99', mac: 'aa:bb:cc:dd:ee:ff' }]);
  assert.equal(engine.zoneFor(0), 'mid');
});

test('an off zone is never driven', () => {
  const { client, engine } = makeEngine();
  engine.setZone(2, 'off');
  engine.setFrame(frame({ bass: 1, mid: 1, high: 1 }));
  engine.tick(0);
  assert.equal(client.calls.some((call) => call.ip === '192.168.1.2'), false);
  assert.equal(client.calls.some((call) => call.ip === '192.168.1.1'), true);
});

test('an offline bulb is skipped until it answers again', () => {
  const { client, engine } = makeEngine();
  engine.setOnline('192.168.1.2', false);
  engine.tick(0);
  assert.equal(client.calls.some((call) => call.ip === '192.168.1.2'), false);
  engine.setOnline('192.168.1.2', true);
  engine.tick(100);
  assert.equal(client.calls.some((call) => call.ip === '192.168.1.2'), true);
});

test('dimming follows the frame, the color glides', () => {
  const { client, engine } = makeEngine({ bulbs: ['192.168.1.1'] });
  const last = () => client.calls.filter((call) => call.ip === '192.168.1.1').at(-1);
  engine.setParam('floor', 0);
  engine.setFrame(frame({ bass: 1 }));
  engine.tick(0);
  assert.equal(last().dimming, 100);
  engine.setFrame(frame({ bass: 0.5 }));
  engine.tick(40);
  const expected = Math.round(Math.pow(0.5, 1.6) * 100);
  assert.equal(last().dimming, expected);

  engine.setParam('palette', 1);
  engine.setParam('hue', 120);
  engine.tick(80);
  const halfway = last().rgb;
  assert.notDeepEqual(halfway, bandColor(0, 'bass'));
  assert.notDeepEqual(halfway, [0, 255, 0]);
  for (let time = 120; time <= 2000; time += 40) engine.tick(time);
  assert.deepEqual(last().rgb, [0, 255, 0]);
});

test('switching off powers the driven bulbs down once', () => {
  const { client, engine } = makeEngine();
  engine.setZone(2, 'off');
  engine.setOnline('192.168.1.3', false);
  engine.setParam('on', 0);
  engine.tick(0);
  engine.tick(100);
  const powers = client.calls.filter((call) => call.kind === 'power');
  assert.equal(powers.length, 1);
  assert.deepEqual(powers[0], { kind: 'power', ip: '192.168.1.1', on: false });
});

test('white LEDs reach the client', () => {
  const { client, engine } = makeEngine();
  engine.setParam('whiteLeds', 1);
  assert.equal(client.whiteLeds, true);
  engine.setParam('whiteLeds', 0);
  assert.equal(client.whiteLeds, false);
});

test('new bulbs start from their own target', () => {
  const { engine } = makeEngine();
  engine.tick(0);
  assert.equal(engine.smoothed.size, 3);
  engine.setBulbs([{ ip: '192.168.1.9' }]);
  assert.equal(engine.smoothed.size, 0);
  engine.tick(100);
  assert.equal(engine.smoothed.size, 1);
});

test('the zone list fills eight slots and defaults to auto', () => {
  const { engine } = makeEngine({ bulbs: ['192.168.1.1'] });
  engine.setZone(1, 'low');
  assert.deepEqual(engine.zoneList().slice(0, 3), ['low', 'auto', 'auto']);
  assert.equal(engine.zoneList().length, 8);
  engine.setZone(1, 'auto');
  assert.equal(engine.zoneFor(0), 'auto');
});

test('unknown params are ignored', () => {
  const { engine } = makeEngine();
  assert.equal(engine.setParam('nope', 1), false);
  assert.equal(engine.setParam('brightness', 'abc'), false);
  assert.equal(engine.setParam('brightness', 500), true);
  assert.equal(engine.params.brightness, 100);
});

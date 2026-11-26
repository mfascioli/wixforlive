'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { Engine, bandFor, levelFromLinear } = require('../device/node/engine');
const { bandColor } = require('../device/node/color');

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
  engine.setBulbs(bulbs.map((ip) => ({ ip })));
  return { client, engine };
}

test('linear amplitude becomes a dB level', () => {
  assert.equal(levelFromLinear(0), 0);
  assert.equal(levelFromLinear(1), 1);
  assert.equal(levelFromLinear(-1), 0);
  assert.equal(levelFromLinear(NaN), 0);
  assert.ok(Math.abs(levelFromLinear(0.5) - 0.8746) < 0.001);
  assert.ok(levelFromLinear(0.004) < 0.01);
});

test('bands follow the bulb order and can be reversed', () => {
  assert.deepEqual([0, 1, 2, 3].map((index) => bandFor(index, 0)), [
    'bass',
    'mid',
    'treble',
    'bass',
  ]);
  assert.deepEqual([0, 1, 2].map((index) => bandFor(index, 1)), ['treble', 'mid', 'bass']);
  assert.equal(bandFor(0, 2), null);
});

test('silence sits on the floor and full level reaches the top', () => {
  const { engine } = makeEngine();
  engine.setParam('floor', 0);
  assert.equal(engine.target(0).dimming, 0);
  engine.band('bass', 1);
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
  engine.band('bass', 1);
  assert.equal(engine.target(0).dimming, 0);
  engine.setParam('reaction', 50);
  assert.equal(engine.target(0).dimming, 50);
});

test('brightness scales the whole output', () => {
  const { engine } = makeEngine();
  engine.setParam('floor', 0);
  engine.setParam('brightness', 50);
  engine.band('bass', 1);
  assert.equal(engine.target(0).dimming, 50);
});

test('a beat adds a flash that decays', () => {
  const { engine } = makeEngine();
  engine.setParam('floor', 0);
  engine.setParam('brightness', 50);
  engine.band('bass', 1);
  const steady = engine.target(0).dimming;
  engine.beat();
  assert.equal(engine.target(0).dimming, steady + 17.5);
  engine.tick(0);
  engine.tick(120);
  assert.ok(engine.flash > 0.3 && engine.flash < 0.4);
  engine.tick(600);
  engine.tick(1100);
  engine.tick(1600);
  assert.equal(engine.flash, 0);
});

test('each bulb gets its band color', () => {
  const { engine } = makeEngine();
  assert.deepEqual(engine.target(0).rgb, bandColor(0, 'bass'));
  assert.deepEqual(engine.target(1).rgb, bandColor(0, 'mid'));
  assert.deepEqual(engine.target(2).rgb, bandColor(0, 'treble'));
});

test('reverse order swaps the outer bands', () => {
  const { engine } = makeEngine();
  engine.setParam('bands', 1);
  assert.deepEqual(engine.target(0).rgb, bandColor(0, 'treble'));
  assert.deepEqual(engine.target(2).rgb, bandColor(0, 'bass'));
});

test('global mode gives every bulb the loudest band', () => {
  const { engine } = makeEngine();
  engine.setParam('bands', 2);
  engine.setParam('floor', 0);
  engine.band('mid', 1);
  assert.equal(engine.target(0).dimming, 100);
  assert.deepEqual(engine.target(0).rgb, bandColor(1, 'bass', 42));
  assert.deepEqual(engine.target(2).rgb, engine.target(0).rgb);
});

test('the first tick snaps, later ticks fade in fast and out slowly', () => {
  const { client, engine } = makeEngine();
  const last = () => client.calls.filter((call) => call.ip === '192.168.1.1').at(-1);
  engine.setParam('floor', 0);
  engine.tick(0);
  assert.equal(last().dimming, 0);
  engine.band('bass', 1);
  engine.tick(100);
  const rising = last().dimming;
  assert.ok(rising > 60 && rising < 95, `rising was ${rising}`);
  engine.band('bass', 0);
  engine.tick(200);
  const falling = last().dimming;
  assert.ok(falling > rising * 0.4, `falling was ${falling}`);
  assert.ok(falling < rising);
});

test('switching off powers the bulbs down once', () => {
  const { client, engine } = makeEngine();
  engine.setParam('on', 0);
  engine.tick(0);
  engine.tick(100);
  const powers = client.calls.filter((call) => call.kind === 'power');
  assert.equal(powers.length, 3);
  assert.ok(powers.every((call) => call.on === false));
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

test('unknown params are ignored', () => {
  const { engine } = makeEngine();
  assert.equal(engine.setParam('nope', 1), false);
  assert.equal(engine.setParam('brightness', 'abc'), false);
  assert.equal(engine.setParam('brightness', 500), true);
  assert.equal(engine.params.brightness, 100);
});

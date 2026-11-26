'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const {
  Liveness,
  normalizeMac,
  probeAll,
  probeBulb,
} = require('../device/node/probe');

function fakeTransport(replies = {}) {
  return {
    asked: [],
    async request(text, ip) {
      const message = JSON.parse(text);
      this.asked.push({ ip, method: message.method });
      const reply = replies[`${ip} ${message.method}`];
      if (reply === undefined) return null;
      if (reply === null) return null;
      if (reply.error) return { error: reply.error };
      return { result: reply };
    },
  };
}

const PILOT = { state: true, dimming: 40, r: 10, g: 20, b: 30 };
const SYSTEM = {
  mac: 'AABBCCDDEEFF',
  moduleName: 'ESP01_SHRGB1C_31',
  fwVersion: '1.30.0',
};

test('a MAC is normalised or rejected', () => {
  assert.equal(normalizeMac('AABBCCDDEEFF'), 'aa:bb:cc:dd:ee:ff');
  assert.equal(normalizeMac('aa-bb-cc-dd-ee-ff'), 'aa:bb:cc:dd:ee:ff');
  assert.equal(normalizeMac('aa:bb:cc'), '');
  assert.equal(normalizeMac(undefined), '');
});

test('a probe reports identity, power and color', async () => {
  const transport = fakeTransport({
    '192.168.1.5 getPilot': PILOT,
    '192.168.1.5 getSystemConfig': SYSTEM,
  });
  const bulb = await probeBulb(transport, '192.168.1.5', { now: () => 7 });
  assert.deepEqual(bulb, {
    ip: '192.168.1.5',
    online: true,
    at: 7,
    mac: 'aa:bb:cc:dd:ee:ff',
    model: 'ESP01_SHRGB1C_31',
    firmware: '1.30.0',
    state: true,
    dimming: 40,
    rgb: [10, 20, 30],
  });
  assert.deepEqual(transport.asked.map((ask) => ask.method), ['getPilot', 'getSystemConfig']);
});

test('a silent bulb is offline', async () => {
  const transport = fakeTransport();
  const bulb = await probeBulb(transport, '192.168.1.6', { retries: 0 });
  assert.equal(bulb.online, false);
  assert.equal(bulb.ip, '192.168.1.6');
  assert.equal(bulb.mac, undefined);
});

test('a pilot from discovery saves a round trip', async () => {
  const transport = fakeTransport({ '192.168.1.5 getSystemConfig': SYSTEM });
  const bulb = await probeBulb(transport, '192.168.1.5', { pilot: PILOT, retries: 0 });
  assert.deepEqual(transport.asked.map((ask) => ask.method), ['getSystemConfig']);
  assert.equal(bulb.online, true);
  assert.deepEqual(bulb.rgb, [10, 20, 30]);
});

test('a bulb without system config is still online', async () => {
  const transport = fakeTransport({ '192.168.1.5 getPilot': PILOT });
  const bulb = await probeBulb(transport, '192.168.1.5', { retries: 0 });
  assert.equal(bulb.online, true);
  assert.equal(bulb.mac, '');
  assert.equal(bulb.model, '');
});

test('an error reply is not retried', async () => {
  const transport = fakeTransport({ '192.168.1.5 getPilot': { error: { code: -1 } } });
  const bulb = await probeBulb(transport, '192.168.1.5', { retries: 3 });
  assert.equal(bulb.online, false);
  assert.equal(transport.asked.length, 1);
});

test('probeAll walks the list in order', async () => {
  const transport = fakeTransport({
    '192.168.1.1 getPilot': PILOT,
    '192.168.1.2 getPilot': PILOT,
  });
  const bulbs = await probeAll(transport, ['192.168.1.1', '192.168.1.2'], { retries: 0 });
  assert.deepEqual(bulbs.map((bulb) => bulb.ip), ['192.168.1.1', '192.168.1.2']);
  assert.ok(bulbs.every((bulb) => bulb.online));
});

test('two misses mark a bulb offline and one answer brings it back', () => {
  let clock = 0;
  const liveness = new Liveness({ failures: 2, base: 1000, now: () => clock });
  assert.equal(liveness.online('192.168.1.5'), true);
  assert.equal(liveness.note('192.168.1.5', false), true);
  assert.equal(liveness.note('192.168.1.5', false), false);
  assert.equal(liveness.online('192.168.1.5'), false);
  assert.equal(liveness.note('192.168.1.5', true), true);
  assert.equal(liveness.online('192.168.1.5'), true);
  assert.equal(clock, 0);
});

test('a failing bulb backs off and is not due yet', () => {
  let clock = 0;
  const liveness = new Liveness({ failures: 1, base: 1000, max: 8000, now: () => clock });
  liveness.note('192.168.1.5', false);
  assert.equal(liveness.due('192.168.1.5'), false);
  clock = 1000;
  assert.equal(liveness.due('192.168.1.5'), true);
  liveness.note('192.168.1.5', false);
  clock = 2500;
  assert.equal(liveness.due('192.168.1.5'), false);
  clock = 4000;
  assert.equal(liveness.due('192.168.1.5'), true);
});

test('forgetting a bulb clears its state', () => {
  const liveness = new Liveness({ failures: 1 });
  liveness.note('192.168.1.5', false);
  liveness.forget('192.168.1.5');
  assert.equal(liveness.online('192.168.1.5'), true);
});

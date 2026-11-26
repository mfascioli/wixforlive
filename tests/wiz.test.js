'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const {
  buildMessage,
  parseMessage,
  discover,
  sortByIp,
  WizClient,
} = require('../device/node/wiz');

function fakeTransport() {
  return {
    sent: [],
    async send(text, ip) {
      this.sent.push({ text, ip });
      return true;
    },
  };
}

function fakeSocket() {
  const handlers = {};
  const socket = {
    sent: [],
    closed: false,
    on(event, handler) {
      handlers[event] = handler;
    },
    bind(callback) {
      callback();
    },
    setBroadcast() {},
    send(payload, port, address) {
      socket.sent.push({ payload: payload.toString(), port, address });
    },
    close() {
      socket.closed = true;
    },
    emit(event, ...args) {
      handlers[event]?.(...args);
    },
  };
  return socket;
}

test('messages are compact JSON with a sequence id', () => {
  assert.equal(
    buildMessage('setPilot', { r: 1, g: 2, b: 3 }, 7),
    '{"id":7,"method":"setPilot","params":{"r":1,"g":2,"b":3}}',
  );
});

test('garbage replies are ignored', () => {
  assert.equal(parseMessage('not json'), null);
  assert.equal(parseMessage('null'), null);
  assert.deepEqual(parseMessage('{"method":"getPilot"}'), { method: 'getPilot' });
});

test('setColor sends a one-way setPilot with an integer dimming', async () => {
  const transport = fakeTransport();
  const client = new WizClient({ transport, now: () => 0 });
  await client.setColor('192.168.1.5', [255.4, 128, 0], 50.6);
  assert.equal(transport.sent.length, 1);
  assert.equal(transport.sent[0].ip, '192.168.1.5');
  const message = parseMessage(transport.sent[0].text);
  assert.equal(message.method, 'setPilot');
  assert.deepEqual(message.params, { r: 255, g: 128, b: 0, dimming: 51, state: true });
});

test('an unchanged color is not resent before the refresh', async () => {
  const transport = fakeTransport();
  let clock = 0;
  const client = new WizClient({ transport, now: () => clock, refresh: 2000 });
  await client.setColor('192.168.1.5', [10, 20, 30], 40);
  await client.setColor('192.168.1.5', [10, 20, 30], 40);
  assert.equal(transport.sent.length, 1);
  clock = 2001;
  await client.setColor('192.168.1.5', [10, 20, 30], 40);
  assert.equal(transport.sent.length, 2);
});

test('white LEDs are applied to the outgoing payload', async () => {
  const transport = fakeTransport();
  const client = new WizClient({ transport, now: () => 0, whiteLeds: true });
  await client.setColor('192.168.1.5', [10, 60, 30], 50);
  const params = parseMessage(transport.sent[0].text).params;
  assert.deepEqual(params, { r: 0, g: 50, b: 20, c: 10, w: 10, dimming: 50, state: true });
});

test('setPower sends setState', async () => {
  const transport = fakeTransport();
  const client = new WizClient({ transport, now: () => 0 });
  await client.setPower('192.168.1.5', false);
  const message = parseMessage(transport.sent[0].text);
  assert.equal(message.method, 'setState');
  assert.deepEqual(message.params, { state: false });
});

test('bulbs sort numerically, not as strings', () => {
  const bulbs = [{ ip: '192.168.1.10' }, { ip: '192.168.1.9' }, { ip: '10.0.0.2' }];
  assert.deepEqual(
    sortByIp(bulbs).map((bulb) => bulb.ip),
    ['10.0.0.2', '192.168.1.9', '192.168.1.10'],
  );
});

test('discovery probes the broadcast address and dedupes replies', async () => {
  const socket = fakeSocket();
  const pending = discover({
    socketFactory: () => socket,
    timeout: 120,
    quiet: 25,
    probes: 1,
  });
  const reply = (state) =>
    Buffer.from(JSON.stringify({ method: 'getPilot', result: { state } }));
  socket.emit('message', reply(true), { address: '192.168.1.9' });
  socket.emit('message', reply(false), { address: '192.168.1.10' });
  socket.emit('message', reply(true), { address: '192.168.1.9' });
  const found = await pending;
  assert.equal(found.length, 2);
  assert.deepEqual(
    found.map((bulb) => bulb.ip).sort(),
    ['192.168.1.10', '192.168.1.9'],
  );
  assert.equal(socket.sent[0].address, '255.255.255.255');
  assert.equal(socket.sent[0].port, 38899);
  assert.equal(socket.closed, true);
});

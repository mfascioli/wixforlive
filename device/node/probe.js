'use strict';

// Discovery answers "which bulbs are out there". Probing answers "who is this
// one, and is it still there". A probe is unicast: it asks a single address and
// waits for a reply, so it can fail per bulb instead of failing the scan.

const { pilotRgb } = require('./color');

const PROBE_TIMEOUT = 600;
const PROBE_RETRIES = 1;
const OFFLINE_FAILURES = 2;
const BACKOFF_BASE = 15000;
const BACKOFF_MAX = 120000;

function normalizeMac(value) {
  const hex = String(value ?? '').toLowerCase().replace(/[^0-9a-f]/g, '');
  if (hex.length !== 12) return '';
  return hex.match(/.{2}/g).join(':');
}

// The identity that survives DHCP. The IP is only a fallback for bulbs whose
// firmware does not answer getSystemConfig.
function bulbKey(bulb) {
  if (!bulb) return '';
  return bulb.mac || bulb.ip || '';
}

async function ask(transport, ip, method, { timeout = PROBE_TIMEOUT, retries = PROBE_RETRIES } = {}) {
  const text = JSON.stringify({ id: 1, method, params: {} });
  for (let attempt = 0; attempt <= retries; attempt += 1) {
    let reply = null;
    try {
      reply = await transport.request(text, ip, { timeout });
    } catch {
      reply = null;
    }
    if (reply && reply.result) return reply.result;
    // The bulb answered with an error: it is awake, and asking again will not
    // change the answer.
    if (reply && reply.error) return null;
  }
  return null;
}

// One bulb. `pilot` is the getPilot result discovery already received, which
// saves a round trip; without it the probe asks for one.
async function probeBulb(transport, ip, options = {}) {
  const { timeout = PROBE_TIMEOUT, retries = PROBE_RETRIES, pilot = null, now = () => Date.now() } = options;
  const at = now();
  const state = pilot || (await ask(transport, ip, 'getPilot', { timeout, retries }));
  if (!state) return { ip, online: false, at };

  const system = (await ask(transport, ip, 'getSystemConfig', { timeout, retries })) || {};
  const dimming = Number(state.dimming);
  return {
    ip,
    online: true,
    at,
    mac: normalizeMac(system.mac),
    model: typeof system.moduleName === 'string' ? system.moduleName : '',
    firmware: typeof system.fwVersion === 'string' ? system.fwVersion : '',
    state: state.state === true,
    dimming: Number.isFinite(dimming) ? dimming : null,
    rgb: pilotRgb(state),
  };
}

async function probeAll(transport, ips, options = {}) {
  const { pilots = new Map(), ...rest } = options;
  const out = [];
  for (const ip of ips) {
    out.push(await probeBulb(transport, ip, { ...rest, pilot: pilots.get(ip) || null }));
  }
  return out;
}

// A bulb that misses two probes in a row is treated as offline: the engine
// stops sending colors to it instead of filling the network with datagrams
// nobody reads. The probe itself backs off so a dead address costs less every
// time it is tried.
class Liveness {
  constructor({
    failures = OFFLINE_FAILURES,
    base = BACKOFF_BASE,
    max = BACKOFF_MAX,
    now = () => Date.now(),
  } = {}) {
    this.failures = Math.max(1, failures);
    this.base = base;
    this.max = max;
    this.now = now;
    this.entries = new Map();
  }

  entry(ip) {
    let entry = this.entries.get(ip);
    if (!entry) {
      entry = { failures: 0, online: true, nextAt: 0 };
      this.entries.set(ip, entry);
    }
    return entry;
  }

  note(ip, ok) {
    const entry = this.entry(ip);
    if (ok) {
      entry.failures = 0;
      entry.online = true;
      entry.nextAt = this.now() + this.base;
      return true;
    }
    entry.failures += 1;
    if (entry.failures >= this.failures) entry.online = false;
    const wait = Math.min(this.max, this.base * 2 ** Math.max(0, entry.failures - this.failures));
    entry.nextAt = this.now() + wait;
    return entry.online;
  }

  online(ip) {
    return this.entries.get(ip)?.online ?? true;
  }

  due(ip) {
    return (this.entries.get(ip)?.nextAt ?? 0) <= this.now();
  }

  forget(ip) {
    this.entries.delete(ip);
  }

  clear() {
    this.entries.clear();
  }
}

module.exports = {
  BACKOFF_BASE,
  BACKOFF_MAX,
  Liveness,
  OFFLINE_FAILURES,
  PROBE_RETRIES,
  PROBE_TIMEOUT,
  ask,
  bulbKey,
  normalizeMac,
  probeAll,
  probeBulb,
};

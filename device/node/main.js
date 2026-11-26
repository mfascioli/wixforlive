'use strict';

// Glue between Max for Live and the engine. Max sends six band levels, a beat
// strength and control values; the analyzer turns the levels into a frame, the
// engine turns the frame into datagrams, and the answers fill the controls and
// the status line.

const max = require('max-api');
const { Analyzer } = require('./analyzer');
const { Engine } = require('./engine');
const { WizClient, UdpTransport, discover, sortByIp } = require('./wiz');
const { Liveness, probeAll } = require('./probe');
const { loadConfig, saveConfig, PARAM_NAMES } = require('./config');
const { ZONE_LABELS } = require('./bands');

const TICK_MS = 40;
const SWEEP_MS = 15000;

const transport = new UdpTransport();
const client = new WizClient({ transport });
const analyzer = new Analyzer({ release: 250 });
const engine = new Engine({ client });
const liveness = new Liveness();

engine.applyConfig(loadConfig());
analyzer.setRelease(engine.params.fade);

let saveTimer = null;
let status = 'idle';
let lastStatus = null;
let busy = false;

function persist() {
  if (saveTimer) clearTimeout(saveTimer);
  saveTimer = setTimeout(() => {
    saveTimer = null;
    try {
      saveConfig({
        bulbs: engine.bulbs,
        zones: Object.fromEntries(engine.zones),
        params: engine.params,
      });
    } catch (error) {
      status = 'save-failed';
      max.post(`wixforlive: cannot save the config: ${error.message}`);
    }
  }, 300);
}

function emitParams() {
  for (const name of PARAM_NAMES) max.outlet(name, engine.params[name]);
}

function emitZones() {
  engine.zoneList().forEach((zone, index) => max.outlet('zone', index + 1, ZONE_LABELS[zone] ?? zone));
}

function emitStatus(force = false) {
  max.outlet('level', Math.round(engine.frame.level * 100));
  const total = engine.bulbs.length;
  const online = engine.bulbs.filter((bulb) => !engine.offline.has(bulb.ip)).length;
  const key = `${total}|${online}|${status}`;
  if (force || key !== lastStatus) {
    lastStatus = key;
    max.outlet('status', total, online, Math.round(1000 / TICK_MS), status);
  }
}

for (const name of PARAM_NAMES) {
  max.addHandler(name, (value) => {
    if (!engine.setParam(name, value)) return;
    if (name === 'fade') analyzer.setRelease(engine.params.fade);
    persist();
  });
}

max.addHandler('levels', (...values) => analyzer.push(values));

max.addHandler('beat', (strength) => {
  const value = Number(strength);
  analyzer.onset(Number.isFinite(value) ? value : 1);
});

// Slot is one-based and follows the bulb order, which is sorted by IP. The
// menu sends its label, so it is lowercased here to reach the canonical name.
max.addHandler('zone', (slot, name) => {
  if (!engine.setZone(slot, String(name).toLowerCase())) return;
  persist();
  emitZones();
});

max.addHandler('scan', async () => {
  if (busy) return;
  busy = true;
  status = 'scanning';
  emitStatus(true);
  try {
    const found = sortByIp(await discover());
    if (!found.length) {
      // A Wi-Fi hiccup must not wipe a working bulb list; the config keeps it.
      status = engine.bulbs.length ? 'ok' : 'empty';
      busy = false;
      emitStatus(true);
      return;
    }
    const known = new Map(engine.bulbs.map((bulb) => [bulb.ip, bulb]));
    const probed = await probeAll(transport, found.map((bulb) => bulb.ip), {
      pilots: new Map(found.map((bulb) => [bulb.ip, bulb])),
      timeout: 500,
      retries: 0,
    });
    const bulbs = probed.map((bulb) => ({
      ip: bulb.ip,
      mac: bulb.mac || known.get(bulb.ip)?.mac || '',
      model: bulb.model || '',
      firmware: bulb.firmware || '',
      name: known.get(bulb.ip)?.name || '',
    }));
    liveness.clear();
    engine.setBulbs(bulbs);
    for (const bulb of bulbs) liveness.note(bulb.ip, true);
    status = bulbs.length ? 'ok' : 'empty';
    persist();
  } catch (error) {
    status = 'scan-failed';
    max.post(`wixforlive: scan failed: ${error.message}`);
  }
  busy = false;
  emitStatus(true);
});

// A bulb that disappears should stop costing 25 datagrams per second. The
// sweep is cheap: one getPilot per bulb every 15 s, backing off on failure.
async function sweep() {
  if (busy || !engine.bulbs.length) return;
  const ips = engine.bulbs.map((bulb) => bulb.ip).filter((ip) => liveness.due(ip));
  if (!ips.length) return;
  busy = true;
  try {
    const results = await probeAll(transport, ips, { timeout: 300, retries: 0 });
    for (const result of results) {
      engine.setOnline(result.ip, liveness.note(result.ip, result.online));
      const bulb = engine.bulbs.find((entry) => entry.ip === result.ip);
      if (bulb && result.mac && !bulb.mac) bulb.mac = result.mac;
    }
  } catch (error) {
    max.post(`wixforlive: sweep failed: ${error.message}`);
  }
  busy = false;
  emitStatus(true);
}

setInterval(() => {
  engine.setFrame(analyzer.frame());
  engine.tick();
  emitStatus();
}, TICK_MS);

setInterval(sweep, SWEEP_MS);

max.addHandler('bang', () => {
  emitParams();
  emitZones();
  emitStatus(true);
});

// Node starts after the patcher, but the first outlet can still race the
// device being ready; one delayed push is enough and keeps the patch simple.
setTimeout(() => {
  emitParams();
  emitZones();
  emitStatus(true);
  max.post(`wixforlive: ${engine.bulbs.length} bulb(s)`);
}, 400);

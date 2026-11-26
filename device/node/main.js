'use strict';

// Glue between Max for Live and the engine. Max sends band levels, a beat
// bang and control values; the engine sends WiZ datagrams and answers with the
// values the patch uses to fill its controls and status line.

const max = require('max-api');
const { Engine } = require('./engine');
const { WizClient, UdpTransport, discover, sortByIp } = require('./wiz');
const { loadConfig, saveConfig, PARAM_NAMES } = require('./config');

const TICK_MS = 40;
const transport = new UdpTransport();
const client = new WizClient({ transport });
const engine = new Engine({ client });

engine.applyConfig(loadConfig());

let saveTimer = null;
let status = 'idle';
let lastStatus = null;

function persist() {
  if (saveTimer) clearTimeout(saveTimer);
  saveTimer = setTimeout(() => {
    saveTimer = null;
    try {
      saveConfig({ bulbs: engine.bulbs, params: engine.params });
    } catch (error) {
      status = 'save-failed';
      max.post(`wixforlive: cannot save the config: ${error.message}`);
    }
  }, 300);
}

function emitParams() {
  for (const name of PARAM_NAMES) max.outlet(name, engine.params[name]);
}

function emitStatus(force = false) {
  const level = Math.max(engine.levels.bass, engine.levels.mid, engine.levels.treble);
  max.outlet('level', Math.round(level * 100));
  const key = `${engine.bulbs.length}|${status}`;
  if (force || key !== lastStatus) {
    lastStatus = key;
    max.outlet('status', engine.bulbs.length, Math.round(1000 / TICK_MS), status);
  }
}

for (const name of PARAM_NAMES) {
  max.addHandler(name, (value) => {
    if (engine.setParam(name, value)) persist();
  });
}

max.addHandler('levels', (bass, mid, treble) => {
  engine.band('bass', bass);
  engine.band('mid', mid);
  engine.band('treble', treble);
});

max.addHandler('beat', () => engine.beat());

max.addHandler('scan', async () => {
  status = 'scanning';
  emitStatus(true);
  try {
    const found = sortByIp(await discover());
    const names = new Map(engine.bulbs.map((bulb) => [bulb.ip, bulb.name]));
    engine.setBulbs(found.map((bulb) => ({ ip: bulb.ip, name: names.get(bulb.ip) || '' })));
    status = engine.bulbs.length ? 'ok' : 'empty';
    persist();
  } catch (error) {
    status = 'scan-failed';
    max.post(`wixforlive: scan failed: ${error.message}`);
  }
  emitStatus(true);
});

max.addHandler('bang', () => {
  emitParams();
  emitStatus(true);
});

setInterval(() => {
  engine.tick();
  emitStatus();
}, TICK_MS);

// Node starts after the patcher, but the first outlet can still race the
// device being ready; one delayed push is enough and keeps the patch simple.
setTimeout(() => {
  emitParams();
  emitStatus(true);
  max.post(`wixforlive: ${engine.bulbs.length} bulb(s)`);
}, 400);

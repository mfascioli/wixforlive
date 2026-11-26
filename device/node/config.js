'use strict';

// One JSON file holds the bulb list, the zone assignments and the control
// values. It lives in the user's Documents folder because a Max for Live device
// is unpacked to a temporary directory, so writing next to the script would not
// survive a reload.

const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const PARAMS = require('../params.json');
const { clamp } = require('./color');
const { ZONES } = require('./bands');

const PARAM_NAMES = Object.keys(PARAMS);
const DEFAULTS = Object.fromEntries(PARAM_NAMES.map((name) => [name, PARAMS[name].default]));
const IPV4 = /^\d{1,3}(\.\d{1,3}){3}$/;
const MAC = /^([0-9a-f]{2}:){5}[0-9a-f]{2}$/i;

function configPath(env = process.env) {
  if (env.WIXFORLIVE_CONFIG) return env.WIXFORLIVE_CONFIG;
  return path.join(os.homedir(), 'Documents', 'wixforlive.json');
}

function normalizeParams(raw) {
  const out = { ...DEFAULTS };
  if (!raw || typeof raw !== 'object') return out;
  for (const name of PARAM_NAMES) {
    if (raw[name] === undefined) continue;
    const value = Number(raw[name]);
    if (Number.isFinite(value)) out[name] = clamp(value, PARAMS[name].min, PARAMS[name].max);
  }
  return out;
}

function normalizeBulbs(raw) {
  if (!Array.isArray(raw)) return [];
  const seen = new Set();
  const out = [];
  for (const entry of raw) {
    const ip = typeof entry === 'string' ? entry : entry?.ip;
    if (typeof ip !== 'string' || !IPV4.test(ip) || seen.has(ip)) continue;
    seen.add(ip);
    const name = typeof entry?.name === 'string' ? entry.name.slice(0, 40) : '';
    const mac = typeof entry?.mac === 'string' && MAC.test(entry.mac) ? entry.mac.toLowerCase() : '';
    out.push({ ip, mac, name });
  }
  return out;
}

// Zones are keyed by MAC or IP. 'auto' is the default, so storing it would only
// make the file bigger; anything that is not a known zone name is dropped.
function normalizeZones(raw) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return {};
  const out = {};
  for (const [key, value] of Object.entries(raw)) {
    if (typeof key !== 'string' || !key) continue;
    if (!ZONES.includes(value) || value === 'auto') continue;
    out[key.slice(0, 40)] = value;
  }
  return out;
}

function normalize(raw) {
  const source = raw && typeof raw === 'object' ? raw : {};
  return {
    version: 1,
    bulbs: normalizeBulbs(source.bulbs),
    zones: normalizeZones(source.zones),
    params: normalizeParams(source.params),
  };
}

function loadConfig(file = configPath()) {
  try {
    return normalize(JSON.parse(fs.readFileSync(file, 'utf8')));
  } catch {
    return normalize({});
  }
}

function saveConfig(config, file = configPath()) {
  const payload = normalize(config);
  fs.mkdirSync(path.dirname(file), { recursive: true });
  const temporary = `${file}.tmp`;
  fs.writeFileSync(temporary, JSON.stringify(payload, null, 2) + '\n', 'utf8');
  fs.renameSync(temporary, file);
  return file;
}

module.exports = {
  PARAMS,
  PARAM_NAMES,
  DEFAULTS,
  configPath,
  normalize,
  normalizeParams,
  normalizeBulbs,
  normalizeZones,
  loadConfig,
  saveConfig,
};

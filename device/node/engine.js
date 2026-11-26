'use strict';

// The engine turns an analysis frame into per-bulb color and dimming. It owns
// no sockets, no timers and no audio: the caller feeds a frame, ticks it at a
// fixed rate and inspects the fake client in tests, so the mapping stays
// deterministic. Smoothing of the levels lives in the analyzer; only the color
// transition is smoothed here, because a palette change should not jump.

const { bandColor, clamp } = require('./color');
const PARAMS = require('../params.json');
const { DEFAULTS } = require('./config');
const { BAND_NAMES, PRESET, ZONES } = require('./bands');

const GAMMA = 1.6;
const COLOR_TAU = 0.08;

function emptyFrame() {
  return {
    bands: Object.fromEntries(BAND_NAMES.map((name) => [name, 0])),
    level: 0,
    centroid: 0,
    beat: 0,
  };
}

// The preset that fills the slots nobody assigned: bass, mid, high, bass...
function presetFor(index, mode) {
  const slot = index % PRESET.length;
  return mode === 1 ? PRESET[PRESET.length - 1 - slot] : PRESET[slot];
}

class Engine {
  constructor({ client = null, config = {}, now = () => Date.now() } = {}) {
    this.client = client;
    this.now = now;
    this.params = { ...DEFAULTS };
    this.bulbs = [];
    this.zones = new Map();
    this.offline = new Set();
    this.frame = emptyFrame();
    this.smoothed = new Map();
    this.lastTick = null;
    this.powerOn = true;
    this.applyConfig(config);
  }

  applyConfig(config = {}) {
    if (config.zones) this.setZones(config.zones);
    if (Array.isArray(config.bulbs)) this.setBulbs(config.bulbs);
    if (config.params) {
      for (const [name, value] of Object.entries(config.params)) this.setParam(name, value);
    }
    this.syncClient();
  }

  setParam(name, value) {
    const spec = PARAMS[name];
    if (!spec) return false;
    const number = Number(value);
    if (!Number.isFinite(number)) return false;
    this.params[name] = clamp(number, spec.min, spec.max);
    this.syncClient();
    return true;
  }

  setBulbs(bulbs) {
    this.bulbs = (Array.isArray(bulbs) ? bulbs : [])
      .filter((bulb) => bulb && typeof bulb.ip === 'string')
      .map((bulb) => ({
        ip: bulb.ip,
        mac: typeof bulb.mac === 'string' ? bulb.mac : '',
        model: typeof bulb.model === 'string' ? bulb.model : '',
        firmware: typeof bulb.firmware === 'string' ? bulb.firmware : '',
        name: typeof bulb.name === 'string' ? bulb.name : '',
      }));
    this.smoothed.clear();
    this.offline.clear();
    this.powerOn = true;
  }

  // Zones are keyed by MAC when the bulb answered getSystemConfig, so the
  // assignment follows the bulb and not the order it happened to be discovered
  // in. The IP is the fallback for bulbs that do not report a MAC.
  setZones(zones) {
    this.zones.clear();
    const source = zones && typeof zones === 'object' ? zones : {};
    for (const [key, value] of Object.entries(source)) {
      if (typeof key !== 'string' || !key) continue;
      if (!ZONES.includes(value) || value === 'auto') continue;
      this.zones.set(key, value);
    }
  }

  zoneList() {
    return Array.from({ length: 8 }, (_, index) => this.zoneFor(index));
  }

  zoneFor(index) {
    const bulb = this.bulbs[index];
    if (!bulb) return 'auto';
    return (bulb.mac && this.zones.get(bulb.mac)) || this.zones.get(bulb.ip) || 'auto';
  }

  // Slot is one-based, the number the patch sends.
  setZone(slot, name) {
    const bulb = this.bulbs[Number(slot) - 1];
    if (!bulb || !ZONES.includes(name)) return false;
    const key = bulb.mac || bulb.ip;
    if (name === 'auto') this.zones.delete(key);
    else this.zones.set(key, name);
    return true;
  }

  setOnline(ip, online) {
    if (online) this.offline.delete(ip);
    else this.offline.add(ip);
  }

  setFrame(frame) {
    if (!frame || typeof frame !== 'object') return false;
    const bands = frame.bands && typeof frame.bands === 'object' ? frame.bands : {};
    for (const name of BAND_NAMES) {
      const value = Number(bands[name]);
      this.frame.bands[name] = Number.isFinite(value) ? clamp(value, 0, 1) : 0;
    }
    const level = Number(frame.level);
    this.frame.level = Number.isFinite(level)
      ? clamp(level, 0, 1)
      : Math.max(...BAND_NAMES.map((name) => this.frame.bands[name]));
    const centroid = Number(frame.centroid);
    this.frame.centroid = Number.isFinite(centroid) ? clamp(centroid, 0, 1) : 0;
    const beat = Number(frame.beat);
    this.frame.beat = Number.isFinite(beat) ? clamp(beat, 0, 1) : 0;
    return true;
  }

  syncClient() {
    if (this.client) this.client.whiteLeds = this.params.whiteLeds >= 0.5;
  }

  // The color and dimming one bulb should reach right now. `null` means the
  // bulb is assigned to 'off' and must not be touched at all.
  target(index) {
    const zone = this.zoneFor(index);
    if (zone === 'off') return null;
    const mode = Math.round(this.params.bands);
    const mix = zone === 'mix' || (zone === 'auto' && mode === 2);
    const band = mix ? null : zone === 'auto' ? presetFor(index, mode) : zone;
    const level = mix ? this.frame.level : this.frame.bands[band] ?? 0;
    const drive = Math.min(1, Math.pow(level, GAMMA) * (this.params.reaction / 100));
    const master = this.params.brightness / 100;
    const floor = this.params.floor;
    let dimming = (floor + (100 - floor) * drive) * master;
    dimming += this.params.beatFlash * this.frame.beat * master;
    const rgb = band
      ? bandColor(this.params.palette, band, this.params.hue)
      : bandColor('mono', null, this.params.hue);
    return { rgb, dimming: clamp(dimming, 0, 100) };
  }

  tick(now = this.now()) {
    const dt = this.lastTick === null ? 0 : clamp((now - this.lastTick) / 1000, 0, 0.25);
    this.lastTick = now;

    if (this.params.on < 0.5) {
      if (this.powerOn) {
        this.powerOn = false;
        this.bulbs.forEach((bulb, index) => {
          if (this.zoneFor(index) === 'off' || this.offline.has(bulb.ip)) return;
          this.client?.setPower(bulb.ip, false);
        });
      }
      return { sent: 0 };
    }
    if (!this.powerOn) {
      this.powerOn = true;
      this.smoothed.clear();
    }

    let sent = 0;
    this.bulbs.forEach((bulb, index) => {
      if (this.offline.has(bulb.ip)) return;
      const target = this.target(index);
      if (!target) return;

      let state = this.smoothed.get(bulb.ip);
      if (!state) {
        state = { rgb: [...target.rgb], dimming: target.dimming };
        this.smoothed.set(bulb.ip, state);
      } else {
        // Dimming already arrives smoothed from the analyzer; only the color
        // gets a short fade, so a palette change glides instead of snapping.
        const alpha = dt <= 0 ? 1 : 1 - Math.exp(-dt / COLOR_TAU);
        state.rgb = state.rgb.map((channel, channelIndex) => {
          return channel + (target.rgb[channelIndex] - channel) * alpha;
        });
        state.dimming = target.dimming;
      }
      if (this.client) {
        this.client.setColor(
          bulb.ip,
          state.rgb.map((channel) => Math.round(channel)),
          Math.round(state.dimming),
        );
        sent += 1;
      }
    });

    return { sent };
  }

  snapshot() {
    return {
      bulbs: this.bulbs.map((bulb) => ({ ...bulb })),
      zones: this.zoneList(),
      params: { ...this.params },
      frame: { ...this.frame, bands: { ...this.frame.bands } },
      offline: [...this.offline],
      packets: this.client?.packets ?? 0,
    };
  }
}

module.exports = { Engine, GAMMA, presetFor };

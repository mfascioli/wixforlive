'use strict';

// The engine turns band levels into per-bulb color and dimming. It owns no
// sockets and no timers: the caller feeds levels, ticks it at a fixed rate and
// inspects the fake client in tests, so the mapping stays deterministic.

const { bandColor, clamp } = require('./color');
const PARAMS = require('../params.json');
const { DEFAULTS } = require('./config');

const BANDS = ['bass', 'mid', 'treble'];
const MIN_DB = -48;
const FLASH_TAU = 0.12;
const GAMMA = 1.6;

function levelFromLinear(linear, minDb = MIN_DB) {
  const value = Number(linear);
  if (!Number.isFinite(value) || value <= 0) return 0;
  const db = 20 * Math.log10(value);
  return clamp((db - minDb) / -minDb, 0, 1);
}

// mode 0: bass, mid, treble, bass, ...
// mode 1: treble, mid, bass, treble, ...
// mode 2: every bulb follows the whole mix
function bandFor(index, mode) {
  if (mode === 2) return null;
  const slot = index % BANDS.length;
  return mode === 1 ? BANDS[BANDS.length - 1 - slot] : BANDS[slot];
}

class Engine {
  constructor({ client = null, config = {}, now = () => Date.now() } = {}) {
    this.client = client;
    this.now = now;
    this.params = { ...DEFAULTS };
    this.bulbs = [];
    this.levels = { bass: 0, mid: 0, treble: 0 };
    this.smoothed = new Map();
    this.flash = 0;
    this.lastTick = null;
    this.powerOn = true;
    this.applyConfig(config);
  }

  applyConfig(config = {}) {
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
      .map((bulb) => ({ ip: bulb.ip, name: typeof bulb.name === 'string' ? bulb.name : '' }));
    this.smoothed.clear();
    this.powerOn = true;
  }

  syncClient() {
    if (this.client) this.client.whiteLeds = this.params.whiteLeds >= 0.5;
  }

  band(name, linear) {
    if (!(name in this.levels)) return false;
    this.levels[name] = levelFromLinear(linear);
    return true;
  }

  beat() {
    this.flash = 1;
  }

  // The color and dimming one bulb should reach right now, before smoothing.
  target(index) {
    const mode = Math.round(this.params.bands);
    const band = bandFor(index, mode);
    const level = band
      ? this.levels[band]
      : Math.max(this.levels.bass, this.levels.mid, this.levels.treble);
    const drive = Math.min(1, Math.pow(level, GAMMA) * (this.params.reaction / 100));
    const master = this.params.brightness / 100;
    const floor = this.params.floor;
    let dimming = (floor + (100 - floor) * drive) * master;
    dimming += this.params.beatFlash * this.flash * master;
    const rgb = band
      ? bandColor(this.params.palette, band, this.params.hue)
      : bandColor('mono', null, this.params.hue);
    return { rgb, dimming: clamp(dimming, 0, 100) };
  }

  tick(now = this.now()) {
    const dt = this.lastTick === null ? 0 : clamp((now - this.lastTick) / 1000, 0, 0.25);
    this.lastTick = now;
    this.flash *= Math.exp(-dt / FLASH_TAU);
    if (this.flash < 0.001) this.flash = 0;

    if (this.params.on < 0.5) {
      if (this.powerOn) {
        this.powerOn = false;
        for (const bulb of this.bulbs) this.client?.setPower(bulb.ip, false);
      }
      return { sent: 0 };
    }
    if (!this.powerOn) {
      this.powerOn = true;
      this.smoothed.clear();
    }

    const fade = this.params.fade / 1000;
    const tauUp = Math.max(0.02, fade / 4);
    const tauDown = Math.max(0.02, fade);
    let sent = 0;

    this.bulbs.forEach((bulb, index) => {
      const target = this.target(index);
      let state = this.smoothed.get(bulb.ip);
      if (!state) {
        state = { rgb: [...target.rgb], dimming: target.dimming };
        this.smoothed.set(bulb.ip, state);
      } else {
        // A VU meter rises fast and falls slowly; a symmetric fade would smear
        // every transient into the next one.
        const tau = target.dimming > state.dimming ? tauUp : tauDown;
        const alpha = dt <= 0 ? 1 : 1 - Math.exp(-dt / tau);
        state.rgb = state.rgb.map((channel, channelIndex) => {
          return channel + (target.rgb[channelIndex] - channel) * alpha;
        });
        state.dimming += (target.dimming - state.dimming) * alpha;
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
      params: { ...this.params },
      levels: { ...this.levels },
      flash: this.flash,
      packets: this.client?.packets ?? 0,
    };
  }
}

module.exports = { Engine, BANDS, MIN_DB, bandFor, levelFromLinear };

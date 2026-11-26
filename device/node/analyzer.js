'use strict';

// The analyzer turns the raw band amplitudes coming from the patch into a frame
// the engine can use: six normalized bands, the loudest band, a spectral
// centroid and a beat envelope. It owns the dB curve, the auto-gain and the
// attack and release, so the engine only maps numbers to light.
//
// Nothing here touches audio: the bands are already filtered taps, and the
// visible signal path (plugin~ to plugout~) never passes through this file.

const { clamp } = require('./color');
const { BANDS, BAND_NAMES } = require('./bands');

const RANGE_DB = 48; // the window below full scale that maps to 0..1
const NOISE_FLOOR = 0.02; // levels under this are silence, not dim light
const MIN_PEAK = 0.05; // the auto-gain never divides by less than this
const TAU_PEAK = 8; // seconds for the peak to fall to 1/e
const ATTACK = 0.03; // seconds, fixed: a kick has to arrive on the next tick
const BEAT_TAU = 0.12; // seconds, the visible length of a beat flash
const DEFAULT_RELEASE = 250; // milliseconds

function dbToLevel(linear, range = RANGE_DB) {
  const value = Number(linear);
  if (!Number.isFinite(value) || value <= 0) return 0;
  return clamp((20 * Math.log10(value) + range) / range, 0, 1);
}

// Where a band sits between the lowest and the highest centre, on a log scale,
// so 60 Hz and 5000 Hz are equally far from the middle of the centroid.
const LOW = Math.log2(BANDS[0].hz);
const SPAN = Math.log2(BANDS[BANDS.length - 1].hz) - LOW;

function bandPosition(index) {
  const band = BANDS[index];
  if (!band) return 0;
  return (Math.log2(band.hz) - LOW) / SPAN;
}

class Analyzer {
  constructor({ release = DEFAULT_RELEASE, now = () => Date.now() } = {}) {
    this.now = now;
    this.release = DEFAULT_RELEASE / 1000;
    this.setRelease(release);
    this.raw = BAND_NAMES.map(() => 0);
    this.peak = BAND_NAMES.map(() => MIN_PEAK);
    this.env = BAND_NAMES.map(() => 0);
    this.beat = 0;
    this.last = null;
  }

  setRelease(ms) {
    this.release = clamp(Number(ms), 20, 2000) / 1000;
  }

  // One raw linear amplitude per band, in the order of BANDS. A missing or
  // non-finite value is silence, never NaN.
  push(values) {
    const list = Array.isArray(values) ? values : [];
    BAND_NAMES.forEach((name, index) => {
      const value = Number(list[index]);
      this.raw[index] = Number.isFinite(value) && value > 0 ? value : 0;
    });
  }

  onset(strength = 1) {
    this.beat = Math.max(this.beat, clamp(strength, 0, 1));
  }

  frame(now = this.now()) {
    const dt = this.last === null ? 0 : clamp((now - this.last) / 1000, 0, 0.25);
    this.last = now;
    const decay = Math.exp(-dt / TAU_PEAK);
    const bands = {};
    let weight = 0;
    let position = 0;

    BAND_NAMES.forEach((name, index) => {
      const level = dbToLevel(this.raw[index]);
      const open = clamp((level - NOISE_FLOOR) / (1 - NOISE_FLOOR), 0, 1);
      // The peak follows the loudest recent moment, so a quiet master and a
      // loud one both reach the top of the range. Without it, `reaction` has
      // to be re-tuned every time the master fader moves.
      this.peak[index] = Math.max(open, this.peak[index] * decay, MIN_PEAK);
      const target = clamp(open / this.peak[index], 0, 1);
      const tau = target > this.env[index] ? ATTACK : this.release;
      const alpha = dt <= 0 ? 1 : 1 - Math.exp(-dt / tau);
      this.env[index] += (target - this.env[index]) * alpha;
      bands[name] = this.env[index];
      weight += this.env[index];
      position += this.env[index] * bandPosition(index);
    });

    this.beat *= Math.exp(-dt / BEAT_TAU);
    if (this.beat < 0.001) this.beat = 0;

    return {
      bands,
      level: Math.max(...BAND_NAMES.map((name) => bands[name])),
      centroid: weight > 0 ? position / weight : 0,
      beat: this.beat,
    };
  }
}

module.exports = {
  Analyzer,
  ATTACK,
  BEAT_TAU,
  DEFAULT_RELEASE,
  MIN_PEAK,
  NOISE_FLOOR,
  RANGE_DB,
  TAU_PEAK,
  bandPosition,
  dbToLevel,
};

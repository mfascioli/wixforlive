'use strict';

// Color helpers shared by the engine and the protocol layer. The white-LED
// mapping follows cB-Sigma/wiz (Apache-2.0): the smallest channel is what red,
// green and blue have in common, so it is sent on both white LEDs instead of
// being mixed from the three colored ones.

const { BAND_NAMES } = require('./bands');

const PALETTE_NAMES = ['spectrum', 'mono', 'amber', 'duo'];

// Six hues, low to high: warm at the bottom, cyan through the middle, violet at
// the top. It reads as one gradient across a row of bulbs instead of three
// unrelated colors.
const SPECTRUM_HUES = {
  sub: 8,
  bass: 28,
  low: 60,
  mid: 160,
  high: 205,
  air: 285,
};

// 'duo' takes the hue dial and puts the complement on the top bands, so the
// low end and the high end pull against each other without a full rainbow.
const DUO_OFFSETS = [0, 0, 30, 150, 180, 180];

function clamp(value, low, high) {
  const number = Number(value);
  if (!Number.isFinite(number)) return low;
  return Math.min(high, Math.max(low, number));
}

function clamp8(value) {
  return Math.round(clamp(value, 0, 255));
}

function hexToRgb(value) {
  let text = String(value ?? '').trim().replace(/^#/, '');
  if (text.length === 3) {
    text = text
      .split('')
      .map((channel) => channel + channel)
      .join('');
  }
  if (!/^[0-9a-fA-F]{6}$/.test(text)) {
    throw new Error('expected a hex color like #ff8800');
  }
  return [0, 2, 4].map((index) => parseInt(text.slice(index, index + 2), 16));
}

function rgbToHex(rgb) {
  return (
    '#' +
    Array.from(rgb, clamp8)
      .map((channel) => channel.toString(16).padStart(2, '0'))
      .join('')
  );
}

function rgbToHsv(rgb) {
  const [r, g, b] = Array.from(rgb, (channel) => clamp(channel, 0, 255) / 255);
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const delta = max - min;
  let hue = 0;
  if (delta > 0) {
    if (max === r) hue = ((g - b) / delta) % 6;
    else if (max === g) hue = (b - r) / delta + 2;
    else hue = (r - g) / delta + 4;
    hue /= 6;
    if (hue < 0) hue += 1;
  }
  return [hue, max === 0 ? 0 : delta / max, max];
}

function hsvToRgb(hue, saturation, value) {
  const h = ((Number(hue) % 1) + 1) % 1;
  const s = clamp(saturation, 0, 1);
  const v = clamp(value, 0, 1);
  const sector = Math.floor(h * 6);
  const fraction = h * 6 - sector;
  const p = v * (1 - s);
  const q = v * (1 - fraction * s);
  const t = v * (1 - (1 - fraction) * s);
  const table = [
    [v, t, p],
    [q, v, p],
    [p, v, t],
    [p, q, v],
    [t, p, v],
    [v, p, q],
  ];
  return table[sector % 6].map((channel) => clamp8(channel * 255));
}

// Move the grey part of an RGB color onto the bulb's white LEDs. Params
// without all of r, g and b come back as a copy.
function whiteLedParams(params) {
  const out = { ...params };
  if (!['r', 'g', 'b'].every((channel) => channel in out)) return out;
  const values = ['r', 'g', 'b'].map((channel) => Number(out[channel]));
  if (!values.every(Number.isFinite)) return out;
  const [r, g, b] = values.map(clamp8);
  const grey = Math.min(r, g, b);
  out.r = r - grey;
  out.g = g - grey;
  out.b = b - grey;
  out.c = grey;
  out.w = grey;
  return out;
}

// The RGB a getPilot result describes, with the white LEDs folded back, so a
// bulb driven with the mapping above reports the color that was sent.
function pilotRgb(info) {
  const values = ['r', 'g', 'b'].map((channel) => Number(info?.[channel]));
  if (!values.every(Number.isFinite)) return null;
  const grey = clamp(Math.round(Math.max(Number(info?.c) || 0, Number(info?.w) || 0)), 0, 255);
  return values.map((channel) => clamp8(channel + grey));
}

// The color a band gets at full value; brightness is carried by dimming, not
// by the color, so every band keeps its hue at any level.
function bandColor(palette, band, hue = 42) {
  const index = typeof palette === 'number' ? Math.round(palette) : PALETTE_NAMES.indexOf(String(palette));
  const name = PALETTE_NAMES[clamp(index, 0, PALETTE_NAMES.length - 1)];
  const base = ((Number(hue) || 0) % 360 + 360) % 360;
  if (name === 'mono') return hsvToRgb(base / 360, 1, 1);
  if (name === 'amber') return hsvToRgb(38 / 360, 1, 1);

  const slot = BAND_NAMES.indexOf(band);
  const position = slot >= 0 ? slot : 0;
  if (name === 'duo') {
    return hsvToRgb(((base + DUO_OFFSETS[position]) % 360) / 360, 1, 1);
  }
  const degrees = SPECTRUM_HUES[BAND_NAMES[position]] ?? SPECTRUM_HUES.sub;
  return hsvToRgb(degrees / 360, 1, 1);
}

module.exports = {
  PALETTE_NAMES,
  SPECTRUM_HUES,
  clamp,
  clamp8,
  hexToRgb,
  rgbToHex,
  rgbToHsv,
  hsvToRgb,
  whiteLedParams,
  pilotRgb,
  bandColor,
};

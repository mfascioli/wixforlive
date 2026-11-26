# Changelog

## 0.1.0-alpha.1 - 2026-11-26

First alpha: an audio-reactive WiZ device for Max for Live.

### Device

- `device/wixforlive.maxpat` with `plugin~` / `plugout~` passthrough, a mono
  sum, six `svf~` band-pass taps (60, 150, 350, 800, 2000, 5000 Hz), `abs~` →
  `slide~` envelopes sampled at 25 Hz and `bonk~` for onsets.
- Native `live.dial` and `live.toggle` controls exposed as Live parameters, a
  `live.numbox` level readout, and the Palette, Bands and zone menus.

### Analyzer

- `device/node/analyzer.js` turns raw amplitudes into a frame: −48 dB curve,
  noise floor, per-band auto-gain with an eight-second peak, 30 ms attack, the
  `fade` release, spectral centroid and a 120 ms beat envelope.
- Auto-gain removes the need to re-tune **Reaction** when the master fader
  moves; a quiet and a loud mix both reach full scale.

### Zones

- Eight bulb slots, each pinned to a band, to **Mix** (loudest band), to **Off**
  (leave it alone) or to **Auto** (the preset: bass, mid, high, bass…).
- Zones are stored per MAC address, so they survive a new DHCP lease, and are
  restored into the menus when the device loads.

### Color

- Four palettes: **Spectrum** (six hues from warm to violet), **Mono** (hue
  dial), **Amber** and **Duo** (hue on the low bands, complement on the top).
- Optional RGB+CW mapping that moves `min(r, g, b)` onto the bulb's `c` and `w`
  channels, following cB-Sigma/wiz (Apache-2.0).

### Discovery and liveness

- Broadcast `getPilot` for discovery, then a unicast `getSystemConfig` probe per
  bulb for MAC, model and firmware.
- A 15 s sweep marks a bulb offline after two misses and stops sending it
  colors; the sweep backs off up to two minutes for addresses that keep failing.
- Status line reports bulbs, online count, tick rate and state.

### Persistence

- Bulb list, zones and control values in `~/Documents/wixforlive.json` (or
  `WIXFORLIVE_CONFIG`), written atomically.

### Tests and docs

- 68 Node tests for analyzer, engine, color, protocol, probe, bands and config;
  `tools/check_patch.py` enforces the patcher contract, including that the six
  taps match `device/node/bands.js`.
- README, AGENTS.md, SECURITY.md, architecture and install notes;
  `assets/device.png` and `assets/patch.png` rendered by `assets/render.py`.

Not ported yet: scenes, power metering, the lux sensor, the web panel and the
video path from `wiz-ambilight`.

# Changelog

## 0.1.0 - 2026-11-26

First public version: an audio-reactive WiZ device for Max for Live.

- **Device:** `device/wixforlive.maxpat` with `plugin~` / `plugout~`
  passthrough, a mono sum, three `svf~` analysis bands (250 Hz low pass, 900 Hz
  band pass, 2.5 kHz high pass), `abs~` → `slide~` envelopes sampled at 25 Hz
  and `bonk~` for onsets. Native `live.dial`, `live.toggle`, `umenu` and
  `live.button` controls, all exposed as Live parameters.
- **Engine:** `device/node/` maps a band level to dimming with a dB curve,
  fast attacks and slow releases, a beat flash and a floor, then sends
  `setPilot` datagrams. Discovery broadcasts `getPilot`, sorts the answer by IP
  and keeps the bulb order stable between scans.
- **Modes:** bass / mid / treble assigned to bulbs in order, reversed, or
  global (every bulb follows the loudest band). Palettes: Spectrum, Mono with a
  hue dial, Amber.
- **White LEDs:** optional RGB+CW mapping that moves `min(r, g, b)` onto the
  bulb's `c` and `w` channels, following cB-Sigma/wiz (Apache-2.0).
- **Persistence:** bulb list and control values in `~/Documents/wixforlive.json`
  (or `WIXFORLIVE_CONFIG`), written atomically.
- **Tests:** 37 Node tests for color, protocol, discovery, engine and config;
  `tools/check_patch.py` enforces the patcher contract.
- **Docs and images:** README, AGENTS.md, SECURITY.md, architecture and install
  notes; `assets/device.png` and `assets/patch.png` rendered by
  `assets/render.py`.

Not ported yet: scenes, power metering, the lux sensor, the web panel and the
video path from `wiz-ambilight`.

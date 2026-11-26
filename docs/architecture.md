# Architecture

## Signal flow

```
Live track
   │
plugin~ ──────────────── plugout~        (audio is never modified)
   │
 +~ ── *~ 0.5                            (mono sum)
   │
   ├── svf~ 250 0.7   → low pass   → abs~ → slide~ 15 250 → snapshot~ ─┐
   ├── svf~ 900 0.6   → band pass  → abs~ → slide~ 15 250 → snapshot~ ─┤
   ├── svf~ 2500 0.7  → high pass  → abs~ → slide~ 15 250 → snapshot~ ─┤
   │                                                                    │
   └── bonk~ ───────────────────────────────────────────────────────────┤
                                                                        │
                                            pack f f f + prepend levels  │
                                                                        ▼
                                                              node.script main.js
                                                                        │
                                              UDP 38899 setPilot / setState
                                                                        │
                                                                     WiZ bulbs
```

`metro 40` bangs the three `snapshot~` objects at 25 Hz; `t b b b` fires them
right to left so `pack f f f` emits `bass mid treble`. `loadbang` starts the
metro.

## Messages

| Direction | Message | Meaning |
| --- | --- | --- |
| Max → Node | `levels <bass> <mid> <treble>` | Linear amplitudes from the three envelopes, 25 Hz |
| Max → Node | `beat` | A `bonk~` onset |
| Max → Node | `<param> <value>` | One of the ten parameters, from a control |
| Max → Node | `scan` | Broadcast discovery |
| Max → Node | `bang` | Re-emit every parameter and the status |
| Node → Max | `<param> <value>` | Restore a control after load |
| Node → Max | `status <bulbs> <rate> <state>` | Status line |
| Node → Max | `level <0–100>` | Loudest band, for the meter |

`status` is only sent when the bulb count or the state changes; `level` is sent
on every tick.

## Modules

| File | Responsibility |
| --- | --- |
| `device/node/main.js` | `max-api` glue: handlers, timers, discovery, persistence |
| `device/node/engine.js` | Levels → per-bulb color and dimming, smoothing, beat flash, power |
| `device/node/color.js` | Hex/RGB/HSV, palettes, RGB+CW mapping and its inverse |
| `device/node/wiz.js` | UDP transport, `setPilot` / `setState`, discovery, dedupe |
| `device/node/config.js` | Read, validate, clamp and atomically write the JSON config |
| `device/params.json` | Names, ranges and defaults shared by engine, patch and checker |

`main.js` is the only file that imports `max-api`. Everything else is plain
Node and runs under `node --test`.

## Mapping

For a linear band amplitude `a`:

```
db    = 20 · log10(max(a, 1e-9))
level = clamp((db + 48) / 48, 0, 1)
drive = min(1, level^1.6 · reaction / 100)
dimming = (floor + (100 − floor) · drive) · brightness / 100
        + beatFlash · flash · brightness / 100
```

`flash` starts at `1` on a beat and decays with `exp(−dt / 0.12)`. Dimming is
smoothed per bulb: the attack uses `fade/4`, the release uses `fade`, so a kick
is visible on the next tick and a decay is not.

Colors come from the palette at full saturation; brightness is carried by
`dimming`, not by the color. **Spectrum** is 12° for bass, 190° for mid and
285° for treble. **Mono** uses the hue dial. **Amber** is 38° for every band.
In **Global** mode every bulb uses the mono hue and the loudest band.

Bulbs are sorted by IPv4 value, so the mapping is stable across scans. Bulb `i`
follows `BANDS[i % 3]`, or the reverse order in the second mode.

## Persistence

`config.js` validates the bulb list (IPv4 literal, deduped) and clamps every
parameter to its range. It writes `~/Documents/wixforlive.json` through a
temporary file and a rename, so a crash cannot truncate the config. The path
can be overridden with `WIXFORLIVE_CONFIG`.

Control values are also Live parameters, so the set itself can automate them;
the JSON is the fallback that survives a device reload.

## Why Node for Max

- Discovery needs a broadcast socket with `SO_BROADCAST` and a listen window.
  `dgram` makes that explicit; `udpsend` does not expose the flag.
- The protocol, color and mapping layers are plain JavaScript and can be unit
  tested without Max. That is the only part of this repository that can be
  verified in CI.
- Node for Max ships with Max, so the device has no external dependency.

## Packaging

The `.maxpat` and the `node/` folder are the device. Max's **Save As Max for
Live Device** collects the referenced script into the `.amxd`; keep the
relative path `node/main.js` unchanged. The config file lives outside the
device on purpose, because a device is unpacked to a temporary directory at
load.

## Tests

`npm test` covers the engine (levels, modes, smoothing, flash, power), color
(hex, HSV, palettes, RGB+CW), protocol (message shape, dedupe, discovery) and
config (validation, clamping, round trip). `tools/check_patch.py` covers the
patcher: every cord, every parameter, every control and the two feeds into
`node.script`.

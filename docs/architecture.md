# Architecture

## Signal flow

```
Live track
   │
plugin~ ──────────────── plugout~        (audio is never modified)
   │
 +~ ── *~ 0.5                            (mono sum)
   │
   ├── svf~ 60   1.2 → abs~ → slide~ → snapshot~ ─┐
   ├── svf~ 150  1.2 → abs~ → slide~ → snapshot~ ─┤
   ├── svf~ 350  1.2 → abs~ → slide~ → snapshot~ ─┤
   ├── svf~ 800  1.2 → abs~ → slide~ → snapshot~ ─┤  pack f f f f f f
   ├── svf~ 2000 1.2 → abs~ → slide~ → snapshot~ ─┤        │
   ├── svf~ 5000 1.2 → abs~ → slide~ → snapshot~ ─┘   prepend levels
   │                                                        │
   └── bonk~ ─────────────────────────────────────── prepend beat
                                                            │
                                                            ▼
                                                    node.script main.js
                                                            │
                                              UDP 38899 setPilot / setState
                                                            │
                                                       WiZ bulbs
```

`metro 40` bangs the six `snapshot~` objects at 25 Hz; `t b b b b b b` fires
right to left, so the pack's left inlet is the last one to receive and the list
goes out in band order.

The band frequencies live in `device/node/bands.js`. `tools/check_patch.py`
reads that file and fails if the patch does not have a matching `svf~` tap, so
the two cannot drift.

## Messages

| Direction | Message | Meaning |
| --- | --- | --- |
| Max → Node | `levels <sub> <bass> <low> <mid> <high> <air>` | Linear amplitudes, 25 Hz |
| Max → Node | `beat <strength>` | A `bonk~` onset, 0–1 |
| Max → Node | `<param> <value>` | One of the ten parameters, from a control |
| Max → Node | `zone <slot> <name>` | Zone menu for bulb `slot` (1–8) |
| Max → Node | `scan` | Broadcast discovery and probe |
| Max → Node | `bang` | Re-emit parameters, zones and status |
| Node → Max | `<param> <value>` | Restore a control after load |
| Node → Max | `zone <slot> <name>` | Restore a zone menu |
| Node → Max | `status <bulbs> <online> <rate> <state>` | Status line |
| Node → Max | `level <0–100>` | Loudest band, for the meter |

`status` is only sent when the bulb count, the online count or the state
changes; `level` is sent on every tick.

## Modules

| File | Responsibility |
| --- | --- |
| `device/node/main.js` | `max-api` glue: handlers, timers, discovery, probing, persistence |
| `device/node/analyzer.js` | Raw amplitudes → frame: dB, auto-gain, attack/release, centroid, beat |
| `device/node/engine.js` | Frame + zones → per-bulb color and dimming, power, offline skip |
| `device/node/probe.js` | Unicast `getPilot` / `getSystemConfig`, MAC identity, liveness and backoff |
| `device/node/color.js` | Hex/RGB/HSV, four palettes, RGB+CW mapping and its inverse |
| `device/node/wiz.js` | UDP transport (broadcast discovery and unicast requests), `setPilot` / `setState`, dedupe |
| `device/node/config.js` | Read, validate, clamp and atomically write the JSON config |
| `device/node/bands.js` | Band names and centres, zone names, the preset order |

`main.js` is the only file that imports `max-api`. Everything else is plain
Node and runs under `node --test`.

## Analyzer

For a linear band amplitude `a`:

```
db    = 20 · log10(max(a, 1e-9))
level = clamp((db + 48) / 48, 0, 1)
open  = clamp((level − 0.02) / 0.98, 0, 1)
peak  = max(open, peak · e^(−dt/8 s), 0.05)
norm  = open / peak
env   = norm with a 30 ms attack and a release from the Fade dial
```

The peak is what makes the device level-independent: the loudest recent moment
of each band *is* full scale. The centroid is the weighted mean of the band
positions on a log scale, so it is 0 when everything is in the sub band and 1
when everything is in the air band. The beat envelope starts at the `bonk~`
strength and decays with a 120 ms time constant.

The frame is:

```js
{ bands: { sub, bass, low, mid, high, air }, level, centroid, beat }
```

`level` is the loudest band, used by **Mix**, **Global** and the meter.

## Engine

```
drive   = min(1, env^1.6 · reaction/100)
dimming = (floor + (100 − floor)·drive) · brightness/100
        + beatFlash · beat · brightness/100
```

The engine resolves a zone per bulb: `off` returns no target at all, `mix` and
the **Global** preset use `frame.level` with the mono hue, and everything else
uses `frame.bands[zone]`. Bulbs on **Auto** take the preset (bass, mid, high,
bass…).

Dimming is not smoothed again in the engine — the analyzer already did it. Only
the color gets an 80 ms fade, so a palette change glides instead of snapping.

## Discovery and liveness

`discover()` broadcasts `getPilot` three times over about two seconds and stops
after a quiet window without new answers. `probeBulb()` then asks each address
`getSystemConfig` unicast for its MAC, model and firmware; the MAC becomes the
identity used for zones.

`Liveness` counts consecutive misses. Two in a row mark a bulb offline: the
engine stops sending it colors and the status line reports the online count.
The sweep runs every 15 s and backs off exponentially up to two minutes for
addresses that keep failing, so a dead bulb costs less over time.

## Persistence

`config.js` validates the bulb list (IPv4 literal, deduped, MAC normalised),
the zones (known names only, `auto` omitted) and clamps every parameter to its
range. It writes `~/Documents/wixforlive.json` through a temporary file and a
rename, so a crash cannot truncate the config. The path can be overridden with
`WIXFORLIVE_CONFIG`.

The dials and toggles are also Live parameters, so the set itself can automate
them; the JSON is what restores them, and the three menus, when the device
reloads. Zone menus are not Live parameters, which is why the config keeps them.

## Why Node for Max

- Discovery needs a broadcast socket with `SO_BROADCAST` and a listen window,
  and probing needs a per-address timeout. `dgram` makes both explicit;
  `udpsend` does not expose the flag.
- The analyzer, protocol, color and mapping layers are plain JavaScript and can
  be unit tested without Max. That is the only part of this repository that can
  be verified in CI.
- Node for Max ships with Max, so the device has no external dependency.

## Packaging

The `.maxpat` and the `node/` folder are the device. Max's **Save As Max for
Live Device** collects the referenced script into the `.amxd`; keep the
relative path `node/main.js` unchanged. The config file lives outside the
device on purpose, because a device is unpacked to a temporary directory at
load.

## Tests

`npm test` covers the analyzer (dB curve, auto-gain, attack/release, centroid,
beat), the engine (zones, preset, floor, reaction, brightness, flash, offline,
color glide, power), color (hex, HSV, four palettes, RGB+CW), protocol (message
shape, dedupe, discovery), probing (identity, liveness, backoff) and config
(validation, clamping, round trip). `tools/check_patch.py` covers the patcher:
every cord, every parameter, every zone slot, the six taps and the two feeds
into `node.script`.

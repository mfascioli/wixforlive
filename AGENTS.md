# AGENTS.md

Project context and standing rules for this repository. Read it before
editing; it wins when a request and the existing files disagree.

## Scope

A Max for Live device that drives WiZ bulbs from Ableton Live's audio. It is
the audio sibling of [`mfascioli/wiz-ambilight`](https://github.com/mfascioli/wiz-ambilight):
same bulbs, same UDP protocol, same color pipeline, but the source is Live
instead of mpv.

The device is **audio only**. Ableton already owns the sound chain, so there is
no EQ, no compressor, no gate and no dynamics processing here: the band split
exists to measure, never to shape. Do not add audio effects, video capture or a
second player.

## Language

Everything that ships is **English**: README, code comments, status messages,
commit messages, image labels, filenames. No Spanish identifiers or aliases.

## Architecture

```
Live track ── plugin~ ── mono sum ── svf~ 60 … 5000 ── abs~ ── slide~
                                                              │
                                                      snapshot~ 25 Hz
                                                              │
                                                       pack + prepend
                                                              │
                                                              ▼
                                                    analyzer.js  (frame)
                                                              │
                                                    engine.js    (zones)
                                                              │
                                                  node.script ── UDP 38899
                                                              │
                                                  route ── controls, zones, status
```

- `plugin~` / `plugout~` keep the audio transparent. Never insert a filter in
  the audible path.
- The six `svf~` taps are measurement, not an EQ. Their frequencies live in
  `device/node/bands.js` and `tools/check_patch.py` compares the patch against
  that file.
- `bonk~` supplies the onset. Do not replace it with a spectral-flux chain
  without a reason: it is one object and it works.
- `analyzer.js` owns the dB curve, the auto-gain, the attack and release, the
  centroid and the beat envelope. It is the only place that turns amplitudes
  into 0..1.
- `engine.js` owns zones, the palette mapping, the floor and the brightness. It
  never sees raw amplitudes.
- `device/params.json` is the single source of truth for numeric parameter
  names, ranges and defaults. The patch, the engine and the checker all read it.

## Contracts

- `tools/check_patch.py` must pass: every patch cord points at a real box and
  outlet, every parameter has a `prepend` box, a control and a `route` outlet,
  the six `svf~` taps match `bands.js`, the `pack` has one inlet per band, all
  eight zone menus exist with a restore chain, and `node.script` is fed by
  `prepend levels` and `prepend beat`.
- `device/wixforlive.maxpat` is the source of truth for the patch. If you
  regenerate it, keep the layout close to the committed one and re-run the
  renderer.
- `npm test` must stay green. Add a test with every behaviour change; the
  analyzer and the engine take an injected clock, and the engine takes a fake
  client, so no timers or sockets are needed.

## Parameters

| Name | Default | Range | Notes |
| --- | ---: | ---: | --- |
| `brightness` | 100 | 0–100 | master dimming |
| `reaction` | 100 | 0–200 | band drive |
| `fade` | 250 | 20–2000 ms | analyzer release; attack is 30 ms |
| `beatFlash` | 35 | 0–100 | onset flash |
| `floor` | 8 | 0–50 | silent-band dimming |
| `palette` | 0 | 0–3 | spectrum, mono, amber, duo |
| `bands` | 0 | 0–2 | preset: low→high, high→low, global |
| `hue` | 42 | 0–360 | mono, and the base of duo |
| `whiteLeds` | 0 | 0–1 | RGB+CW mapping |
| `on` | 1 | 0–1 | power the bulbs down |

Zones are not a numeric parameter: they are a `{ "<mac or ip>": "<zone>" }`
map in the config file, and eight menus in the patch. Renaming a parameter
means touching `params.json`, the patch (control id, `prepend`, `route`
argument) and the tests.

## Bands and zones

`BANDS` is `sub 60`, `bass 150`, `low 350`, `mid 800`, `high 2000`, `air 5000`
Hz. The preset for a bulb on **Auto** is bass, mid, high, bass… — the six bands
are too close together to cycle one bulb at a time.

A zone is `auto`, `off`, a band name, or `mix`. `off` means the engine never
touches that bulb; `mix` means it follows the loudest band with the mono hue.
Zones are keyed by MAC when the bulb reports one, so a new DHCP lease does not
lose the assignment.

## Audio → light

```
db    = 20·log10(raw)
level = clamp((db + 48) / 48, 0, 1)
open  = clamp((level − 0.02) / 0.98, 0, 1)
peak  = max(open, peak·e^(−dt/8), 0.05)
norm  = open / peak
env   = attack 30 ms, release = fade
drive = min(1, env^1.6 · reaction/100)
dimming = (floor + (100 − floor)·drive) · brightness/100 + beatFlash·beat·brightness/100
```

Do not reintroduce a symmetric fade: the analyzer's attack has to be faster
than its release, or every transient smears into the next one.

## Protocol

- Compact JSON over UDP `38899`, `setPilot` with `r`, `g`, `b`, `dimming`,
  `state`. One-way: never wait for an ACK in the color path.
- Resend an unchanged color every 2 s so a lost datagram cannot leave a bulb
  stuck.
- Discovery broadcasts `getPilot` three times and collects answers for a quiet
  window; sort the result by IP.
- Probing is unicast: `getPilot` for liveness, `getSystemConfig` for MAC, model
  and firmware. Two misses mark a bulb offline and the engine skips it; the
  sweep backs off exponentially.
- White LEDs follow cB-Sigma/wiz (Apache-2.0): move `min(r, g, b)` to both `c`
  and `w`, and fold it back for any swatch.

## Files and privacy

- The only file written is `~/Documents/wixforlive.json` (or
  `WIXFORLIVE_CONFIG`). Write atomically; never write inside the device folder,
  which Max unpacks to a temporary directory.
- No telemetry, no HTTP, no DNS, no subprocess, no `eval`. Keep it that way.
- `device/node/main.js` is the only file that imports `max-api`; it must stay
  free of logic that the tests need.

## Images

- `assets/device.png` and `assets/patch.png` are generated by
  `assets/render.py` with Pillow. `patch.png` reads the actual `.maxpat`, so
  box text and cords cannot drift; `device.png` is a layout mockup.
- Use the bundled Fira Sans Condensed in `assets/fonts/` (SIL OFL). Do not add
  a second font set.
- Never present the images as screenshots of a running Max. They are
  renderings, and the README says so.

## Git

- Conventional Commits: `feat:`, `fix:`, `docs:`, `chore:`, `release:`.
  Imperative subject, body explaining what and why, no emoji.
- Do not commit, tag or push unless the user asks. Report uncommitted changes.
- Keep `AGENTS.md` current when a rule changes.

## Testing checklist

- `npm test`: analyzer, engine, color, protocol, probe and config.
- `npm run check`: JS syntax plus the patcher contract.
- `python assets/render.py` after moving a box or changing a label.
- Manual, once Max is available: load the device on the Master track, scan,
  confirm the status line shows bulbs and online count, play a kick and check
  that the bass bulb moves while the air bulb stays dim. Pull a bulb's power
  and confirm it drops to offline after two sweeps.
- No hardware in this environment: never claim a real-bulb or in-Live test that
  was not run.

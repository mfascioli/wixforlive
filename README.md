# WiZ for Live

![Device view: a charcoal panel with an amber signal strip, six dials, eight zone menus and a status line](assets/device.png)

Audio-reactive WiZ lights inside Ableton Live. The device listens to the track
it sits on, splits the signal into six bands, and paints each bulb with its
band's color and level over the UDP protocol the bulbs already speak.

It is the Live sibling of [**wiz-ambilight**](https://github.com/mfascioli/wiz-ambilight):
same bulbs, same protocol, same color pipeline. That project follows the video
mpv is playing; this one follows the music Live is playing, and ships as a Max
for Live device instead of a player script.

> The image above is a layout mockup rendered from the patch by
> `assets/render.py`. The repository is built without Max installed, so it is
> not a screenshot of a running device.

## What it does not do

- **No EQ and no compressor.** Ableton's chain already shapes the sound, so the
  device only measures it. The band split exists to decide which bulb follows
  which part of the mix, not to change the audio.
- **No video.** There is no screen capture, no second player and no frame
  sampling.
- **No cloud.** Discovery is a UDP broadcast on the local network; nothing
  leaves the LAN.

## Requirements

| | |
| --- | --- |
| Ableton Live 11 or 12 **Suite** | Max for Live is included in Suite |
| Max 8.6 or newer | Only to open and save the device; not needed at show time |
| WiZ bulbs | Same LAN, UDP port `38899` |
| Node for Max | Bundled with Max, nothing to install |

## Install

1. Open `device/wixforlive.maxpat` in Max.
2. **File → Save As Max for Live Device**, next to the `node` folder, as
   `wixforlive.amxd`.
3. Drop the device on the **Master** track (or any track you want it to
   follow).
4. Press **Scan network**. The bulbs answer with their address, model and
   firmware, and the status line reports how many were found and how many
   answered the last probe.

The `.maxpat` is the source and the `.amxd` is what Live loads; the binary is
not committed. Opening the `.maxpat` in Max outside a device shows a
`plugin~` warning, which disappears once it is saved as a device.

## Controls

| Control | Range | What it does |
| --- | --- | --- |
| **Brightness** | 0–100 % | Master dimming applied after the band level. |
| **Reaction** | 0–200 % | How hard a band drives its bulb. `0` leaves every bulb on the floor. |
| **Fade** | 20–2000 ms | Release time. The attack is fixed at 30 ms, so a kick rises on the next tick and falls slowly. |
| **Beat flash** | 0–100 % | Extra dimming on an onset from `bonk~`, decaying in about 120 ms. |
| **Floor** | 0–50 % | Dimming a silent band keeps, so the room never goes fully black between notes. |
| **Hue** | 0–360° | Color for the **Mono** palette, and the base for **Duo**. |
| **Palette** | Spectrum / Mono / Amber / Duo | Spectrum runs warm to violet across the six bands; Mono uses the hue dial; Amber is one warm hue everywhere; Duo puts the complement on the top bands. |
| **Bands** | Low to High / High to Low / Global | The preset for every bulb left on **Auto**. Global makes all of them follow the loudest band. |
| **Zones 1–8** | Auto / Off / Sub … Air / Mix | Pins one bulb to one band. **Off** leaves it alone; **Mix** follows the whole signal. |
| **White LEDs** | on / off | Moves `min(r, g, b)` onto the bulb's `c` and `w` channels. |
| **Lights** | on / off | Powers the bulbs down and stops sending colors. |
| **Scan network** | button | Broadcasts `getPilot` and replaces the bulb list. |
| **Level** | meter | The loudest band, 0–100, to check that audio is reaching the device. |

Dials and toggles are Live parameters, so they can be automated, mapped to
macros and saved with the set. The **Palette**, **Bands** and zone menus are
not parameters: their values live in the config file. Zones follow the bulb's
MAC address, not its IP.

## How it works

![The Max patcher: plugin~ into a mono sum, six svf~ band-pass taps, abs~, slide~ and snapshot~ into pack, plus node.script and the controls](assets/patch.png)

`plugin~` receives the track and `plugout~` returns it untouched: the device is
transparent to the audio. The signal is summed to mono and split six ways with
`svf~` band-pass taps at 60, 150, 350, 800, 2000 and 5000 Hz. Each band gets an
envelope (`abs~` then `slide~ 10 40`, fast enough to only de-ripple between
ticks), sampled at 25 Hz by `snapshot~` and packed into one list. `bonk~` watches
the same mono signal and sends the onset strength.

The analyzer in `device/node/analyzer.js` turns those raw amplitudes into a
frame:

```
raw → dB curve (−48 dB) → noise floor → auto-gain → attack / release → frame
```

The auto-gain tracks a per-band peak that decays over eight seconds, so a quiet
master and a loud one both reach the top of the range; without it, **Reaction**
has to be re-tuned every time the master fader moves. The frame also carries the
loudest band, a spectral centroid (where the energy sits, from the band
centres) and the beat envelope.

The engine maps the frame to light: `dimming = (floor + (100 − floor) · drive) ·
brightness/100`, where `drive = min(1, level^1.6 · reaction/100)`, plus the beat
flash. Colors come from the palette at full saturation; brightness is carried by
dimming, not by the color.

Bulbs are sorted by IP address, which keeps bulb 1 the same bulb between scans.
A bulb left on **Auto** follows the preset: 1 bass, 2 mid, 3 high, 4 bass again.

## Discovery and liveness

**Scan network** broadcasts `getPilot` three times over about two seconds and
keeps every answer. Each bulb that answers is then probed once with unicast
`getSystemConfig`, which returns its MAC, model and firmware; the MAC is the
identity that survives a DHCP change.

While the device runs, a sweep asks each bulb `getPilot` every 15 seconds. Two
misses in a row mark it offline and the engine stops sending colors to it, so a
bulb that was unplugged does not cost 25 datagrams per second. A bulb that
answers again comes back on the next tick, and the sweep backs off up to two
minutes for addresses that keep failing.

## Configuration

The bulb list, the zone assignments and the control values live in
`~/Documents/wixforlive.json`. Set `WIXFORLIVE_CONFIG` to use another path. The
file is written atomically and only when something changes; delete it to start
from the defaults. Zones are keyed by MAC (or by IP for bulbs that do not report
one), so they survive a reorder or a new lease.

## Limits

- Version 0.1.0-alpha.1 is an alpha. It drives color and dimming only: scenes,
  power metering and the lux sensor from `wiz-ambilight` are not ported yet.
- It has not been run against a physical bulb or inside Live: the machine that
  builds this repository has neither Max nor WiZ hardware. The protocol,
  analyzer, mapping and configuration layers are covered by the Node tests.
- The analysis bands overlap by design. They are a vibe, not a spectrum
  analyzer; a bass note also moves the low band.
- Windows may ask for a firewall exception the first time the device scans.
  Allow it for private networks, or enter the bulb IPs in the config file.

## Credits

- [**cB-Sigma/wiz**](https://github.com/cB-Sigma/wiz) by Abhinav Gautam
  (Apache-2.0): the RGB+CW mapping and the `getPower` / `pc` behaviour come
  from there.
- [**wiz-ambilight**](https://github.com/mfascioli/wiz-ambilight): the protocol
  layer, color pipeline and documentation style this device inherits.
- **Fira Sans Condensed** (SIL OFL) for the images in `assets/fonts/`.

## Development

```bash
npm test          # analyzer, engine, bands, protocol, probe and config tests
npm run check     # JS syntax plus the patcher contract
python assets/render.py   # regenerate assets/device.png and assets/patch.png
```

`tools/check_patch.py` fails if the patch loses an audio object, a parameter, a
zone slot, a patch cord or the `node.script` feed, or if its six `svf~` taps
drift from `device/node/bands.js`. See [`docs/architecture.md`](docs/architecture.md)
for the message flow and [`docs/install.md`](docs/install.md) for packaging
notes.

## License

MIT. See [`LICENSE`](LICENSE).

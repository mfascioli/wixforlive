# WiZ for Live

![Device view: a charcoal panel with an amber signal strip and six dials for brightness, reaction, fade, beat flash, floor and hue](assets/device.png)

Audio-reactive WiZ lights inside Ableton Live. The device listens to the track
it sits on, splits the signal into bass, mid and treble, and paints each bulb
with its band's color and level over the UDP protocol the bulbs already speak.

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
4. Press **Scan network**. The bulbs answer with their address and the status
   line reports how many were found.

The `.maxpat` is the source and the `.amxd` is what Live loads; the binary is
not committed. Opening the `.maxpat` in Max outside a device shows a
`plugin~` warning, which disappears once it is saved as a device.

## Controls

| Control | Range | What it does |
| --- | --- | --- |
| **Brightness** | 0–100 % | Master dimming applied after the band level. |
| **Reaction** | 0–200 % | How hard a band drives its bulb. `0` leaves every bulb on the floor. |
| **Fade** | 20–2000 ms | Release time. The attack is a quarter of it, so a kick rises fast and falls slowly. |
| **Beat flash** | 0–100 % | Extra dimming on an onset from `bonk~`, decaying in about 120 ms. |
| **Floor** | 0–50 % | Dimming a silent band keeps, so the room never goes fully black between notes. |
| **Hue** | 0–360° | Color for the **Mono** palette. |
| **Palette** | Spectrum / Mono / Amber | Spectrum gives bass a warm hue, mid a cyan one and treble a violet one. |
| **Bands** | Low to High / High to Low / Global | How bulb order maps to bands; **Global** makes every bulb follow the loudest band. |
| **White LEDs** | on / off | Moves `min(r, g, b)` onto the bulb's `c` and `w` channels. |
| **Lights** | on / off | Powers the bulbs down and stops sending colors. |
| **Scan network** | button | Broadcasts `getPilot` and replaces the bulb list. |
| **Level** | meter | The loudest band, 0–100, to check that audio is reaching the device. |

All controls are Live parameters, so they can be automated, mapped to macros
and saved with the set.

## How it works

![The Max patcher: plugin~ into a mono sum, three svf~ bands, abs~, slide~ and snapshot~ into pack, plus node.script and the controls](assets/patch.png)

`plugin~` receives the track and `plugout~` returns it untouched: the device is
transparent to the audio. The signal is summed to mono and split three ways
with `svf~`: a 250 Hz low pass for bass, a 900 Hz band pass for mid and a
2.5 kHz high pass for treble. Each band gets an envelope (`abs~` then
`slide~ 15 250`), sampled at 25 Hz by `snapshot~` and packed into one list.
`bonk~` watches the same mono signal and sends the beat.

`node.script` turns a band level into a dimming value with a dB curve, sends
`setPilot` datagrams and restores the controls when the device loads. The
engine is plain Node, so the mapping is unit tested outside Max.

Bulbs are sorted by IP address, which keeps bulb 1 the same bulb between scans.
Bulb 1 follows bass, 2 mid, 3 treble, 4 bass again, and so on. **Bands** can
reverse that order or put every bulb on the loudest band.

## Configuration

The bulb list and the control values live in `~/Documents/wixforlive.json`.
Set `WIXFORLIVE_CONFIG` to use another path. The file is written atomically
and only when something changes; delete it to start from the defaults.

## Limits

- Version 0.1.0 drives color and dimming only. Scenes, power metering and the
  lux sensor from `wiz-ambilight` are not ported yet.
- It has not been run against a physical bulb or inside Live: the machine that
  builds this repository has neither Max nor WiZ hardware. The protocol,
  mapping and configuration layers are covered by the Node tests.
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
npm test          # engine, protocol and config tests (node --test)
npm run check     # JS syntax plus the patcher contract
python assets/render.py   # regenerate assets/device.png and assets/patch.png
```

`tools/check_patch.py` fails if the patch loses an audio object, a parameter,
a patch cord or the `node.script` feed, so a hand edit cannot silently break
the engine contract. See [`docs/architecture.md`](docs/architecture.md) for the
message flow and [`docs/install.md`](docs/install.md) for packaging notes.

## License

MIT. See [`LICENSE`](LICENSE).

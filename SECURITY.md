# Security

This device drives lights on your local network. It does not need the internet,
an account or elevated rights, and it should be easy to check that.

## Trust model

A Max for Live device is executable: Max patchers run JavaScript, load
externals and can start Node processes with your user rights. Loading an
`.amxd` from an untrusted source is the same decision as running an installer.
This repository keeps the device small enough to read.

## What this device runs

- `device/wixforlive.maxpat`: Max objects only. The audio path is
  `plugin~` → `svf~` → `abs~` → `slide~` → `snapshot~` and `plugout~`; no
  external package, no `mxj`, no shell object.
- `device/node/*.js`: plain Node, loaded by `node.script`. It uses
  `node:dgram` for UDP, `node:fs` for one JSON file and `max-api` for the
  device messages. It does **not** use `child_process`, `eval`, `Function`,
  `vm` or dynamic imports.
- `tools/check_patch.py` and `assets/render.py` are development tools. The
  device never runs them.

You can confirm the engine side with:

```bash
grep -rn "child_process\|eval(\|Function(\|require('vm')\|import(" device/node
```

The only match should be none.

## Network

- **Discovery:** one UDP broadcast of `{"method":"getPilot","params":{}}` to
  `255.255.255.255:38899`, repeated up to three times, for at most 2.2 s.
- **Probing:** after discovery, one unicast `getSystemConfig` per bulb for its
  MAC, model and firmware. While the device runs, a sweep asks each bulb
  `getPilot` every 15 seconds, with exponential backoff up to two minutes for
  addresses that do not answer.
- **Control:** `setPilot` and `setState` datagrams to the IPs that answered
  discovery, or to the addresses in the config file. Nothing else.
- No HTTP, no DNS, no cloud endpoint, no analytics. The bulbs are addressed by
  IPv4 literal; a hostname is never resolved.
- On Windows the first scan may trigger a firewall prompt. Allow it for
  **private** networks only.

## Files

- Reads and writes `~/Documents/wixforlive.json` (override with
  `WIXFORLIVE_CONFIG`). The file holds the bulb addresses, the zone assignments
  and the control values; nothing else.
- Writes are atomic: a temporary file in the same folder is renamed over the
  target, so a crash cannot leave a half-written config.
- The device never writes inside its own folder. Max unpacks a device to a
  temporary directory, so a file written there would disappear and is a bad
  habit to copy.

## Privacy

There is no telemetry and no identifier. The device sends colors and power
state to bulbs on the LAN and keeps the settings on disk. Your audio is
analysed in the Max graph and never leaves the machine; no samples are stored
or transmitted.

## Provenance

- The engine, patch and tools in this repository are original, derived from
  the author's [`wiz-ambilight`](https://github.com/mfascioli/wiz-ambilight)
  (MIT).
- The RGB+CW mapping follows
  [`cB-Sigma/wiz`](https://github.com/cB-Sigma/wiz) by Abhinav Gautam
  (Apache-2.0).
- `assets/fonts/` is Fira Sans Condensed under the SIL Open Font License; it is
  used only by `assets/render.py` and never loaded by Max.
- There is no installer and no downloaded binary. The `.amxd` is produced
  locally by Max from the committed `.maxpat`.

## Limits

- No third-party audit. The code is small and the tests cover the protocol,
  mapping and configuration, but that is not a security review.
- The device has not been run against physical bulbs or inside Live in this
  build environment. Treat the first session as a test.
- Max and Live themselves are closed-source and run with your user rights. This
  project cannot make a malicious `.amxd` from somewhere else safe; only load
  devices you trust.
- The config file is plain JSON and readable by your user account. It contains
  no secrets, so it is not encrypted.

## Reporting

Open an issue at <https://github.com/mfascioli/wixforlive/issues> with the
version, the platform and the steps to reproduce. Do not include bulb
addresses, MAC addresses or anything else from your network that you would not
publish.

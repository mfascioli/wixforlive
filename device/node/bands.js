'use strict';

// The analysis bands, low to high. Each `hz` is the centre of a band-pass tap
// in the patch, so changing a number here means changing the patch and the
// checker: tools/check_patch.py compares both and fails if they drift.

const BANDS = [
  { name: 'sub', hz: 60 },
  { name: 'bass', hz: 150 },
  { name: 'low', hz: 350 },
  { name: 'mid', hz: 800 },
  { name: 'high', hz: 2000 },
  { name: 'air', hz: 5000 },
];

const BAND_NAMES = BANDS.map((band) => band.name);

// A zone menu offers every band, plus two special cases: 'auto' keeps the
// preset order for that slot and 'off' leaves the bulb alone. 'auto' comes
// first so a menu nobody touched already means the safe thing.
const ZONES = ['auto', 'off', ...BAND_NAMES, 'mix'];

// The menus show capitalised labels, but the engine, the config file and the
// messages all use the lowercase name. Keeping the two apart means the UI can
// read well without the zone names becoming case-sensitive everywhere.
const ZONE_LABELS = Object.fromEntries(
  ZONES.map((zone) => [zone, zone.charAt(0).toUpperCase() + zone.slice(1)]),
);

// The preset keeps the device useful before anyone opens a zone menu: bulb 1
// follows the bass, 2 the mid, 3 the high, 4 the bass again. The six bands are
// too close together to cycle through one bulb at a time.
const PRESET = ['bass', 'mid', 'high'];

module.exports = { BANDS, BAND_NAMES, ZONES, ZONE_LABELS, PRESET };

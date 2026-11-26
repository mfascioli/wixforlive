#!/usr/bin/env python3
"""Check the Max for Live patcher against the engine contract.

The patch is the source of truth, but it is easy to break it by hand: a patch
cord to a missing outlet, a renamed control, a band the engine analyses and the
device does not, a palette that exists in color.js and not in the menu. This
mirrors tests/test_design.py in mpv-config: an edit that drifts from the
contract fails here.
"""

from __future__ import annotations

import json
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
PATCH = ROOT / "device" / "wixforlive.maxpat"
PARAMS = ROOT / "device" / "params.json"
BANDS = ROOT / "device" / "node" / "bands.js"
COLOR = ROOT / "device" / "node" / "color.js"
NODE = ROOT / "device" / "node"

ZONE_SLOTS = 8
CONTROL_MESSAGES = {"levels", "beat", "scan", "zone"}


def fail(message: str) -> None:
    print(f"FAIL: {message}")
    raise SystemExit(1)


def read_bands() -> list[tuple[str, int]]:
    text = BANDS.read_text(encoding="utf-8")
    found = re.findall(r"\{\s*name:\s*'([a-z]+)',\s*hz:\s*(\d+)\s*\}", text)
    if not found:
        fail("could not read the band list from device/node/bands.js")
    return [(name, int(hz)) for name, hz in found]


def read_palettes() -> list[str]:
    text = COLOR.read_text(encoding="utf-8")
    match = re.search(r"PALETTE_NAMES\s*=\s*\[([^\]]+)\]", text)
    if not match:
        fail("could not read PALETTE_NAMES from device/node/color.js")
    return re.findall(r"'([a-z]+)'", match.group(1))


def main() -> int:
    patcher = json.loads(PATCH.read_text(encoding="utf-8"))["patcher"]
    params = json.loads(PARAMS.read_text(encoding="utf-8"))
    bands = read_bands()
    palettes = read_palettes()
    boxes = {entry["box"]["id"]: entry["box"] for entry in patcher["boxes"]}
    lines = [entry["patchline"] for entry in patcher["lines"]]
    texts = [box.get("text", "") for box in boxes.values()]

    # Audio objects: the six taps have to match bands.js, or the engine reads a
    # frame whose labels do not mean what the patch measured.
    for required in ("plugin~", "plugout~", "bonk~", "metro 40"):
        if required not in texts:
            fail(f"missing audio object: {required}")
    for name, hz in bands:
        if f"svf~ {hz} 1.2" not in texts:
            fail(f"missing band tap for {name}: svf~ {hz} 1.2")
        if f"snap_{name}" not in boxes:
            fail(f"missing snapshot~ for band {name}")

    pack = next((box for box in boxes.values() if box.get("text", "").startswith("pack ")), None)
    if pack is None:
        fail("missing pack")
    if pack["numinlets"] != len(bands):
        fail(f"pack has {pack['numinlets']} inlets for {len(bands)} bands")

    # Node for Max.
    if not any(text.startswith("node.script ") for text in texts):
        fail("missing node.script")
    node_box = next(box for box in boxes.values() if box.get("text", "").startswith("node.script "))
    script = node_box["text"].split()[1]
    if not (ROOT / "device" / script).is_file():
        fail(f"node script does not exist: device/{script}")
    node_id = node_box["id"]

    # Patch cords.
    for line in lines:
        source, outlet = line["source"]
        target, inlet = line["destination"]
        if source not in boxes:
            fail(f"patch cord from unknown box: {source}")
        if target not in boxes:
            fail(f"patch cord to unknown box: {target}")
        if outlet >= boxes[source].get("numoutlets", 0):
            fail(f"{source} has no outlet {outlet}")
        if inlet >= boxes[target].get("numinlets", 0):
            fail(f"{target} has no inlet {inlet}")

    prepends = {
        box["text"].split(maxsplit=1)[1]
        for box in boxes.values()
        if box.get("text", "").startswith("prepend ")
    }
    selectors = {
        box["text"].split()[1]
        for box in boxes.values()
        if box.get("text", "").startswith("prepend ")
    }
    route_box = next(
        (box for box in boxes.values() if box.get("text", "").startswith("route ")),
        None,
    )
    if route_box is None:
        fail("missing route")
    routed = route_box["text"].split()[1:]
    if len(routed) != route_box["numoutlets"]:
        fail("route needs one outlet per argument")

    # Every parameter reaches the engine, comes back to a control and has one.
    for name in params:
        if name not in prepends:
            fail(f"parameter {name} has no prepend box")
        if name not in routed:
            fail(f"parameter {name} is not restored by route")
        if f"ctl_{name}" not in boxes:
            fail(f"parameter {name} has no control")
        control = boxes[f"ctl_{name}"]
        if control["maxclass"] not in ("live.dial", "live.toggle", "umenu", "live.numbox"):
            fail(f"ctl_{name} is a {control['maxclass']}")

    for name in CONTROL_MESSAGES:
        if name not in selectors:
            fail(f"message {name} has no prepend box")

    for name in ("status", "level"):
        if name not in routed:
            fail(f"route is missing {name}")

    # Menus have to offer what the engine can do.
    palette_menu = boxes["ctl_palette"]
    if len(palette_menu.get("items", [])) != len(palettes):
        fail(f"palette menu has {len(palette_menu.get('items', []))} items for {len(palettes)} palettes")
    bands_menu = boxes["ctl_bands"]
    if len(bands_menu.get("items", [])) != 3:
        fail("bands menu needs three modes")

    # Zones: eight slots, each menu feeding a prepend and restored by the route.
    if "zone" not in routed:
        fail("route is missing zone")
    # The menu labels are the capitalised zone names; main.js lowercases them on
    # the way in and capitalises them on the way out, so the order and the text
    # have to match exactly or a restored menu would show the wrong item.
    zone_labels = ["Auto", "Off"] + [name.capitalize() for name, _ in bands] + ["Mix"]
    for slot in range(1, ZONE_SLOTS + 1):
        menu_id = f"zone_menu_{slot}"
        if menu_id not in boxes:
            fail(f"missing {menu_id}")
        items = boxes[menu_id].get("items", [])
        if items != zone_labels:
            fail(f"{menu_id} items {items} do not match {zone_labels}")
        if f"zone {slot}" not in prepends:
            fail(f"missing prepend zone {slot}")
        if f"set_zone_{slot}" not in boxes:
            fail(f"missing the restore box for zone {slot}")

    # The engine must be fed audio: the pack and the bonk both reach it.
    incoming = [line for line in lines if line["destination"][0] == node_id]
    sources = {boxes[line["source"][0]].get("text", "") for line in incoming}
    for required in ("prepend levels", "prepend beat"):
        if required not in sources:
            fail(f"node.script is not fed by {required}")

    beat_id = next(key for key, box in boxes.items() if box.get("text") == "prepend beat")
    if not any(
        line["destination"][0] == beat_id and boxes[line["source"][0]].get("text") == "bonk~"
        for line in lines
    ):
        fail("bonk~ does not feed the beat message")

    print(
        f"patch ok: {len(boxes)} boxes, {len(lines)} cords, "
        f"{len(params)} parameters, {len(bands)} bands, {ZONE_SLOTS} zones"
    )
    return 0


if __name__ == "__main__":
    sys.exit(main())

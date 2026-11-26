#!/usr/bin/env python3
"""Check the Max for Live patcher against the engine contract.

The patch is the source of truth, but it is easy to break it by hand: a patch
cord to a missing outlet, a renamed control, a parameter the engine has and the
device does not. This mirrors tests/test_design.py in mpv-config: a restyle or
an edit that drifts from the contract fails CI.
"""

from __future__ import annotations

import json
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
PATCH = ROOT / "device" / "wixforlive.maxpat"
PARAMS = ROOT / "device" / "params.json"
NODE = ROOT / "device" / "node"

AUDIO_OBJECTS = ("plugin~", "plugout~", "svf~ 250 0.7", "svf~ 900 0.6", "svf~ 2500 0.7", "bonk~", "metro 40")
CONTROL_MESSAGES = {"levels", "beat", "scan"}


def fail(message: str) -> None:
    print(f"FAIL: {message}")
    raise SystemExit(1)


def main() -> int:
    patcher = json.loads(PATCH.read_text(encoding="utf-8"))["patcher"]
    params = json.loads(PARAMS.read_text(encoding="utf-8"))
    boxes = {entry["box"]["id"]: entry["box"] for entry in patcher["boxes"]}
    lines = [entry["patchline"] for entry in patcher["lines"]]

    texts = [box.get("text", "") for box in boxes.values()]
    for required in AUDIO_OBJECTS:
        if required not in texts:
            fail(f"missing audio object: {required}")

    if not any(text.startswith("node.script ") for text in texts):
        fail("missing node.script")
    node_box = next(box for box in boxes.values() if box.get("text", "").startswith("node.script "))
    script = node_box["text"].split()[1]
    if not (ROOT / "device" / script).is_file():
        fail(f"node script does not exist: device/{script}")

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
    route_box = next(
        (box for box in boxes.values() if box.get("text", "").startswith("route ")),
        None,
    )
    if route_box is None:
        fail("missing route")
    routed = route_box["text"].split()[1:]
    if len(routed) != route_box["numoutlets"]:
        fail("route needs one outlet per argument")

    for name in params:
        if name not in prepends:
            fail(f"parameter {name} has no prepend box")
        if name not in routed:
            fail(f"parameter {name} is not restored by route")
        if f"ctl_{name}" not in boxes:
            fail(f"parameter {name} has no control")

    for name in CONTROL_MESSAGES - set(params):
        if name not in prepends:
            fail(f"message {name} has no prepend box")

    for name in ("status", "level"):
        if name not in routed:
            fail(f"route is missing {name}")

    # The engine must be fed audio: the pack and the bonk both reach it.
    node_id = next(key for key, box in boxes.items() if box.get("text", "").startswith("node.script "))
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

    # Every control the engine restores must exist as a dial, toggle or menu.
    for name in params:
        control = boxes[f"ctl_{name}"]
        if control["maxclass"] not in ("live.dial", "live.toggle", "umenu", "live.numbox"):
            fail(f"ctl_{name} is a {control['maxclass']}")

    print(f"patch ok: {len(boxes)} boxes, {len(lines)} cords, {len(params)} parameters")
    return 0


if __name__ == "__main__":
    sys.exit(main())

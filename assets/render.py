#!/usr/bin/env python3
"""Render the documentation images from the device itself.

`patch.png` is drawn from `device/wixforlive.maxpat`: every box, every patch
cord and every label comes from the patcher, so the image cannot drift from the
patch. `device.png` lays the same controls out the way the device reads in
Live's device view; it is a mockup of the layout, not a screenshot of a running
Max (this repository is built without Max installed).

    python3 assets/render.py
"""

from __future__ import annotations

import json
import math
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont

HERE = Path(__file__).resolve().parent
ROOT = HERE.parent
PATCH = ROOT / "device" / "wixforlive.maxpat"

AMBER = (252, 190, 17)
AMBER_DIM = (120, 92, 12)
INK = (232, 232, 234)
MUTED = (138, 141, 148)
FAINT = (92, 95, 102)
PANEL = (28, 29, 32)
PANEL_TOP = (35, 36, 39)
CARD = (42, 43, 47)
EDGE = (63, 65, 71)
BACKGROUND = (23, 24, 26)
GRID = (30, 31, 34)
SIGNAL = (252, 190, 17)
MESSAGE = (108, 112, 121)

FONTS = {
    "regular": HERE / "fonts" / "FiraSansCondensed-Regular.ttf",
    "semibold": HERE / "fonts" / "FiraSansCondensed-SemiBold.ttf",
    "heavy": HERE / "fonts" / "FiraSansCondensed-Heavy.ttf",
}


def font(weight: str, size: int) -> ImageFont.FreeTypeFont:
    return ImageFont.truetype(str(FONTS[weight]), size)


def fit(draw, text: str, weight: str, size: int, width: float, minimum: int = 8):
    while size > minimum:
        candidate = font(weight, size)
        if draw.textlength(text, font=candidate) <= width:
            return candidate
        size -= 1
    return font(weight, minimum)


def label(draw, xy, text, weight="regular", size=11, fill=MUTED, anchor="la"):
    draw.text(xy, text, font=font(weight, size), fill=fill, anchor=anchor)


def section(draw, x, y, text):
    label(draw, (x, y), text, "semibold", 10, FAINT)
    draw.line((x + 74, y + 6, x + 900, y + 6), fill=(38, 39, 43), width=1)


# --------------------------------------------------------------------------- #
# Device mockup
# --------------------------------------------------------------------------- #


def knob(draw, cx, cy, radius, value, caption, reading):
    start, end = 135, 405
    draw.ellipse(
        (cx - radius, cy - radius, cx + radius, cy + radius),
        fill=(38, 39, 43), outline=(58, 60, 66), width=1,
    )
    draw.arc(
        (cx - radius + 4, cy - radius + 4, cx + radius - 4, cy + radius - 4),
        start, end, fill=(58, 60, 66), width=3,
    )
    angle = math.radians(start + (end - start) * value)
    draw.arc(
        (cx - radius + 4, cy - radius + 4, cx + radius - 4, cy + radius - 4),
        start, start + (end - start) * value, fill=AMBER, width=3,
    )
    inner = radius - 9
    draw.line(
        (cx, cy, cx + inner * math.cos(angle), cy + inner * math.sin(angle)),
        fill=AMBER, width=2,
    )
    label(draw, (cx, cy + radius + 6), caption, "semibold", 10, INK, "ma")
    label(draw, (cx, cy + radius + 20), reading, "regular", 10, AMBER, "ma")


def pill(draw, box, text, active=True, size=10, width=1):
    x, y, w, h = box
    fill = (48, 40, 16) if active else (34, 35, 38)
    edge = AMBER_DIM if active else EDGE
    draw.rounded_rectangle((x, y, x + w, y + h), radius=4, fill=fill, outline=edge, width=width)
    label(draw, (x + w / 2, y + h / 2 + 1), text, "semibold", size,
          AMBER if active else MUTED, "mm")


def render_device():
    width, height = 1080, 600
    img = Image.new("RGB", (width, height), (16, 17, 19))
    draw = ImageDraw.Draw(img)

    draw.rounded_rectangle((18, 18, width - 18, height - 18), radius=10,
                           fill=PANEL, outline=(48, 50, 55), width=1)
    draw.rounded_rectangle((18, 18, width - 18, 92), radius=10, fill=PANEL_TOP)
    draw.rectangle((18, 82, width - 18, 92), fill=PANEL_TOP)
    draw.rectangle((18, 18, width - 18, 21), fill=AMBER)

    label(draw, (44, 34), "WiZ for Live", "heavy", 26, INK)
    label(draw, (44, 66), "AUDIO-REACTIVE WIZ LIGHTS FOR ABLETON LIVE", "semibold", 10, MUTED)
    pill(draw, (width - 190, 42, 112, 22), "MAX FOR LIVE", True)
    draw.ellipse((width - 62, 44, width - 44, 62), fill=AMBER)
    draw.ellipse((width - 56, 50, width - 50, 56), fill=PANEL_TOP)

    section(draw, 44, 108, "SIGNAL")
    chips = ["plugin~", "+~", "svf~ ×6", "abs~", "slide~", "snapshot~", "node.script"]
    x = 44
    for index, text in enumerate(chips):
        w = 132 if text == "node.script" else 108
        draw.rounded_rectangle((x, 126, x + w, 154), radius=4, fill=CARD, outline=EDGE, width=1)
        label(draw, (x + w / 2, 140), text, "regular", 11, INK, "mm")
        x += w
        if index < len(chips) - 1:
            label(draw, (x + 8, 140), "›", "regular", 13, AMBER, "mm")
            x += 18
    label(draw, (44, 162), "mono sum  ·  6 bands  ·  25 Hz analysis  ·  passthrough untouched",
          "regular", 10, FAINT)

    section(draw, 44, 190, "LIGHTS")
    dials = [
        (100, 0.55, "Brightness", "55"),
        (260, 0.50, "Reaction", "100"),
        (420, 0.12, "Fade", "250 ms"),
        (580, 0.35, "Beat flash", "35"),
        (740, 0.16, "Floor", "8"),
        (900, 0.12, "Hue", "42°"),
    ]
    for cx, value, caption, reading in dials:
        knob(draw, cx, 240, 34, value, caption, reading)

    menus = [
        (44, "Palette", "Spectrum"),
        (236, "Bands", "Low to High"),
    ]
    for x, caption, value in menus:
        label(draw, (x, 316), caption, "semibold", 10, MUTED)
        draw.rounded_rectangle((x, 334, x + 160, 366), radius=4, fill=CARD, outline=EDGE, width=1)
        label(draw, (x + 10, 350), value, "regular", 11, INK, "lm")
        label(draw, (x + 146, 350), "▾", "regular", 10, MUTED, "mm")

    label(draw, (428, 316), "White LEDs", "semibold", 10, MUTED)
    draw.rounded_rectangle((428, 334, 456, 362), radius=5, fill=(48, 40, 16), outline=AMBER_DIM, width=1)
    draw.ellipse((435, 341, 449, 355), fill=AMBER)

    label(draw, (500, 316), "Lights", "semibold", 10, MUTED)
    draw.rounded_rectangle((500, 334, 528, 362), radius=5, fill=(48, 40, 16), outline=AMBER_DIM, width=1)
    draw.ellipse((507, 341, 521, 355), fill=AMBER)

    pill(draw, (572, 334, 140, 30), "SCAN NETWORK", False, 10)

    label(draw, (736, 316), "Level", "semibold", 10, MUTED)
    draw.rounded_rectangle((736, 340, 940, 352), radius=3, fill=(34, 35, 38), outline=EDGE, width=1)
    draw.rounded_rectangle((736, 340, 736 + 204 * 0.38, 352), radius=3, fill=AMBER)
    label(draw, (950, 346), "38", "regular", 10, AMBER, "lm")

    section(draw, 44, 392, "ZONES")
    zones = ["Bass", "Mid", "Air", "Auto", "Auto", "Off", "Auto", "Auto"]
    for index, zone in enumerate(zones):
        x = 44 + index * 110
        active = zone not in ("Auto", "Off")
        fill = (48, 40, 16) if active else (34, 35, 38)
        edge = AMBER_DIM if active else EDGE
        draw.rounded_rectangle((x, 410, x + 100, 442), radius=4, fill=fill, outline=edge, width=1)
        label(draw, (x + 50, 427), zone, "semibold", 11,
              AMBER if active else (FAINT if zone == "Off" else MUTED), "mm")
    label(draw, (44, 450), "bulb 1 to 8  ·  a zone pins one bulb to a band  ·  Auto follows the preset",
          "regular", 10, FAINT)

    draw.rounded_rectangle((44, 478, width - 44, 516), radius=4, fill=(33, 34, 37), outline=(44, 46, 51), width=1)
    label(draw, (58, 497), "3 bulbs", "semibold", 11, INK, "lm")
    label(draw, (120, 497), "·", "regular", 11, FAINT, "lm")
    label(draw, (134, 497), "3 online", "regular", 11, MUTED, "lm")
    label(draw, (200, 497), "·", "regular", 11, FAINT, "lm")
    label(draw, (214, 497), "25 Hz", "regular", 11, MUTED, "lm")
    label(draw, (266, 497), "·", "regular", 11, FAINT, "lm")
    label(draw, (280, 497), "ok", "regular", 11, AMBER, "lm")
    label(draw, (width - 58, 497), "wixforlive.json", "regular", 10, FAINT, "rm")

    label(draw, (44, 532), "6 bands  ·  8 zone slots  ·  4 palettes  ·  discovery and liveness probing",
          "regular", 10, FAINT)

    img.save(HERE / "device.png")
    print(f"wrote {HERE / 'device.png'}")


# --------------------------------------------------------------------------- #
# Patcher render
# --------------------------------------------------------------------------- #


def port_y(box, index, key):
    count = max(1, box.get(key, 1))
    y0, height = box["patching_rect"][1], box["patching_rect"][3]
    if count == 1:
        return y0 + height / 2
    return y0 + 3 + index * ((height - 6) / (count - 1))


def draw_cord(draw, source, outlet, target, inlet, colour, width):
    sx = source["patching_rect"][0] + source["patching_rect"][2]
    sy = port_y(source, outlet, "numoutlets")
    dx = target["patching_rect"][0]
    dy = port_y(target, inlet, "numinlets")
    if dx >= sx + 12:
        mid = (sx + dx) / 2
        points = [(sx, sy), (mid, sy), (mid, dy), (dx, dy)]
    else:
        low = max(sy, dy) + 14
        points = [(sx, sy), (sx + 10, sy), (sx + 10, low), (dx - 10, low), (dx - 10, dy), (dx, dy)]
    draw.line(points, fill=colour, width=width, joint="curve")
    for x, y in ((sx, sy), (dx, dy)):
        draw.ellipse((x - 2, y - 2, x + 2, y + 2), fill=colour)


def render_patch():
    data = json.loads(PATCH.read_text(encoding="utf-8"))["patcher"]
    boxes = {entry["box"]["id"]: entry["box"] for entry in data["boxes"]}
    lines = [entry["patchline"] for entry in data["lines"]]
    rect = data["rect"]

    margin, bar = 26, 46
    width = int(rect[2]) + margin * 2
    height = int(rect[3]) + margin + bar + 22
    img = Image.new("RGB", (width, height), BACKGROUND)
    draw = ImageDraw.Draw(img)

    for x in range(0, width, 15):
        for y in range(bar, height, 15):
            draw.point((x, y), fill=GRID)

    draw.rectangle((0, 0, width, bar), fill=(20, 21, 23))
    draw.rectangle((0, bar - 1, width, bar), fill=(48, 50, 55))
    label(draw, (margin, 14), "wixforlive.maxpat", "semibold", 13, INK)
    label(draw, (margin + 150, 16), f"Max 8  ·  {len(boxes)} boxes  ·  {len(lines)} cords",
          "regular", 10, FAINT)

    for line in lines:
        source = boxes[line["source"][0]]
        target = boxes[line["destination"][0]]
        index = line["source"][1]
        types = source.get("outlettype", [])
        colour = SIGNAL if index < len(types) and types[index] == "signal" else MESSAGE
        width_px = 2 if colour == SIGNAL else 1

        sx = source["patching_rect"][0] + source["patching_rect"][2] + margin
        sy = port_y(source, index, "numoutlets") + bar
        dx = target["patching_rect"][0] + margin
        dy = port_y(target, line["destination"][1], "numinlets") + bar
        if dx >= sx + 12:
            mid = (sx + dx) / 2
            points = [(sx, sy), (mid, sy), (mid, dy), (dx, dy)]
        else:
            low = max(sy, dy) + 16
            points = [(sx, sy), (sx + 10, sy), (sx + 10, low),
                      (dx - 10, low), (dx - 10, dy), (dx, dy)]
        draw.line(points, fill=colour, width=width_px, joint="curve")

    for box in boxes.values():
        x, y, w, h = box["patching_rect"]
        x += margin
        y += bar
        kind = box["maxclass"]
        text = box.get("text", "")

        if kind == "comment":
            label(draw, (x, y + 2), text, "regular", 10, FAINT)
            continue
        if kind == "live.dial":
            cx, cy, radius = x + w / 2, y + h / 2, min(w, h) / 2 - 2
            draw.ellipse((cx - radius, cy - radius, cx + radius, cy + radius),
                         fill=(36, 37, 41), outline=EDGE, width=1)
            draw.arc((cx - radius + 4, cy - radius + 4, cx + radius - 4, cy + radius - 4),
                     135, 330, fill=AMBER, width=2)
            continue
        if kind == "live.toggle":
            draw.rounded_rectangle((x + 2, y + 2, x + w - 2, y + h - 2), radius=4,
                                   fill=(48, 40, 16), outline=AMBER_DIM, width=1)
            draw.ellipse((x + 8, y + 8, x + w - 8, y + h - 8), fill=AMBER)
            continue
        if kind == "live.button":
            draw.ellipse((x + 2, y + 2, x + w - 2, y + h - 2), fill=(36, 37, 41),
                         outline=EDGE, width=1)
            continue
        if kind == "live.numbox":
            draw.rounded_rectangle((x, y, x + w, y + h), radius=3, fill=(36, 37, 41),
                                   outline=EDGE, width=1)
            label(draw, (x + 6, y + h / 2), "0", "regular", 10, MUTED, "lm")
            continue
        if kind == "umenu":
            draw.rounded_rectangle((x, y, x + w, y + h), radius=3, fill=CARD,
                                   outline=EDGE, width=1)
            items = box.get("items", [])
            label(draw, (x + 6, y + h / 2), items[0] if items else "", "regular", 10, INK, "lm")
            label(draw, (x + w - 8, y + h / 2), "▾", "regular", 9, MUTED, "mm")
            continue

        is_node = text.startswith("node.script ")
        fill = (38, 40, 44) if is_node else CARD
        outline = AMBER_DIM if is_node else EDGE
        draw.rounded_rectangle((x, y, x + w, y + h), radius=3, fill=fill,
                               outline=outline, width=1)
        shown = text
        chosen = fit(draw, shown, "regular", 10, w - 8, 7)
        if chosen.size <= 7 and draw.textlength(shown, font=chosen) > w - 8:
            while len(shown) > 4 and draw.textlength(shown + "…", font=chosen) > w - 8:
                shown = shown[:-1]
            shown += "…"
        label(draw, (x + 5, y + h / 2), shown, "regular", chosen.size, INK, "lm")

    img.save(HERE / "patch.png")
    print(f"wrote {HERE / 'patch.png'}")


if __name__ == "__main__":
    render_device()
    render_patch()

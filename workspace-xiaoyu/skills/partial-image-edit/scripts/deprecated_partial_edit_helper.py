#!/usr/bin/env python3
# DEPRECATED: legacy crop/paste helper. Do not use for current partial-image-edit workflow.
# Use crop_and_stitch.js + partial_edit_gate.js instead. Kept only for old recovery/reference.
"""Crop a local image region and paste an edited crop back with feathered edges."""

from __future__ import annotations

import argparse
import json
from pathlib import Path
from typing import Tuple

from PIL import Image, ImageFilter


def parse_box(raw: str, width: int, height: int) -> Tuple[int, int, int, int]:
    parts = [p.strip() for p in raw.split(",")]
    if len(parts) != 4:
        raise ValueError("box must be x,y,w,h")

    values = []
    dims = [width, height, width, height]
    for p, dim in zip(parts, dims):
        if p.endswith("%"):
            values.append(float(p[:-1]) / 100.0 * dim)
        else:
            values.append(float(p))
    x, y, w, h = values
    if w <= 0 or h <= 0:
        raise ValueError("box width/height must be positive")
    return round(x), round(y), round(w), round(h)


def clamp(v: int, lo: int, hi: int) -> int:
    return max(lo, min(hi, v))


def padded_box(box: Tuple[int, int, int, int], img_w: int, img_h: int, padding: float) -> Tuple[int, int, int, int]:
    x, y, w, h = box
    pad_x = round(w * padding)
    pad_y = round(h * padding)
    x1 = clamp(x - pad_x, 0, img_w)
    y1 = clamp(y - pad_y, 0, img_h)
    x2 = clamp(x + w + pad_x, 0, img_w)
    y2 = clamp(y + h + pad_y, 0, img_h)
    return x1, y1, x2 - x1, y2 - y1


def crop(args: argparse.Namespace) -> None:
    src = Image.open(args.input).convert("RGBA")
    img_w, img_h = src.size
    user_box = parse_box(args.box, img_w, img_h)
    final_box = padded_box(user_box, img_w, img_h, args.padding)
    x, y, w, h = final_box
    out = src.crop((x, y, x + w, y + h))
    Path(args.output).parent.mkdir(parents=True, exist_ok=True)
    out.save(args.output)

    meta = {
        "source": str(Path(args.input).resolve()),
        "source_size": [img_w, img_h],
        "user_box_xywh": list(user_box),
        "crop_box_xywh": list(final_box),
        "padding": args.padding,
        "crop_size": [w, h],
    }
    Path(args.meta).parent.mkdir(parents=True, exist_ok=True)
    Path(args.meta).write_text(json.dumps(meta, ensure_ascii=False, indent=2), encoding="utf-8")
    print("OK")


def paste(args: argparse.Namespace) -> None:
    base = Image.open(args.input).convert("RGBA")
    edit = Image.open(args.edit).convert("RGBA")
    meta = json.loads(Path(args.meta).read_text(encoding="utf-8"))
    x, y, w, h = meta["crop_box_xywh"]
    edit = edit.resize((w, h), Image.Resampling.LANCZOS)

    feather = max(0, int(args.feather))
    if feather > 0:
        mask = Image.new("L", (w, h), 255)
        # Keep the center solid, soften only the outer rim.
        rim = Image.new("L", (w, h), 0)
        inner = (feather, feather, max(feather, w - feather), max(feather, h - feather))
        solid = Image.new("L", (max(1, inner[2] - inner[0]), max(1, inner[3] - inner[1])), 255)
        rim.paste(solid, (inner[0], inner[1]))
        mask = rim.filter(ImageFilter.GaussianBlur(radius=feather / 2))
    else:
        mask = Image.new("L", (w, h), 255)

    base.alpha_composite(edit, (x, y)) if feather == 0 else base.paste(edit, (x, y), mask)
    Path(args.output).parent.mkdir(parents=True, exist_ok=True)
    ext = Path(args.output).suffix.lower()
    if ext in {".jpg", ".jpeg"}:
        base.convert("RGB").save(args.output, quality=args.quality, optimize=True)
    else:
        base.save(args.output)
    print("OK")


def main() -> None:
    parser = argparse.ArgumentParser()
    sub = parser.add_subparsers(dest="cmd", required=True)

    c = sub.add_parser("crop")
    c.add_argument("--input", required=True)
    c.add_argument("--box", required=True, help="x,y,w,h in pixels or percentages, e.g. 10%,30%,50%,20%")
    c.add_argument("--output", required=True)
    c.add_argument("--meta", required=True)
    c.add_argument("--padding", type=float, default=0.12)
    c.set_defaults(func=crop)

    p = sub.add_parser("paste")
    p.add_argument("--input", required=True)
    p.add_argument("--edit", required=True)
    p.add_argument("--meta", required=True)
    p.add_argument("--output", required=True)
    p.add_argument("--feather", type=int, default=24)
    p.add_argument("--quality", type=int, default=94)
    p.set_defaults(func=paste)

    args = parser.parse_args()
    args.func(args)


if __name__ == "__main__":
    main()

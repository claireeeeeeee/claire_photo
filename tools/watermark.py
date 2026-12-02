#!/usr/bin/env python3
"""Portfolio watermarking.

Unwatermarked originals live in originals/ (gitignored, never pushed), mirroring
the public asset paths:  originals/portfolio/<album>/<NN>.<ext>
                    ->  assets/portfolio/<album>/<NN>.webp

Each photo is marked with its photographer: a faint tiled name plus a clearer
"<name> 摄" signature in the bottom-right corner. The photographer comes from
data/albums.json (album "by", or per-photo "photo_by"), and the name and id from
data/site.json "photographers" ("id", "mark").

Usage
  python3 tools/watermark.py                      # rebuild every watermarked image
  python3 tools/watermark.py --only cafe-01       # rebuild one album
  python3 tools/watermark.py --import DIR --album xilanhua-01 --by xilanhua
        # copy photos from DIR (sorted by name) into originals/portfolio/xilanhua-01/
        # as the next free NN numbers, then build their watermarked webp files
        # (--by is only needed when the album has no "by" in albums.json yet)
"""
import argparse
import json
import shutil
import sys
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont, ImageOps

ROOT = Path(__file__).resolve().parent.parent
ORIG = ROOT / "originals" / "portfolio"
OUT = ROOT / "assets" / "portfolio"

FONT = "/System/Library/Fonts/Hiragino Sans GB.ttc"
MAX_SIDE = 1600        # long side of the published image
QUALITY = 82           # webp quality
ANGLE = 30             # degrees, text rises left -> right
SIZE = 0.055           # font size as a fraction of the short side
FILL = (255, 255, 255, 58)
SHADOW = (0, 0, 0, 22)  # keeps the mark visible on white backgrounds
SIGN = False           # "<name> 摄" corner signature (off: user found it ugly)
SIGN_SIZE = 0.042      # signature font size, fraction of the short side
SIGN_FILL = (255, 255, 255, 215)
SIGN_SHADOW = (0, 0, 0, 110)
EXTS = {".jpg", ".jpeg", ".png", ".webp", ".heic"}


def load(path):
    im = ImageOps.exif_transpose(Image.open(path)).convert("RGB")
    im.thumbnail((MAX_SIDE, MAX_SIDE), Image.LANCZOS)
    return im


def photographers():
    site = json.loads((ROOT / "data" / "site.json").read_text())
    return {p["id"]: p for p in site.get("photographers", []) if p.get("id")}


def owner_of(asset, by=None):
    """Photographer id for a public asset path like assets/portfolio/a/01.webp."""
    if by:
        return by
    for a in json.loads((ROOT / "data" / "albums.json").read_text()):
        if asset in (a.get("photo_by") or {}):
            return a["photo_by"][asset]
        if asset in (a.get("images") or []) or a.get("id") == Path(asset).parent.name:
            if a.get("by"):
                return a["by"]
    return None


def watermark(im, text):
    TEXT = text
    w, h = im.size
    fs = max(18, int(min(w, h) * SIZE))
    font = ImageFont.truetype(FONT, fs)
    probe = ImageDraw.Draw(im)
    l, t, r, b = probe.textbbox((0, 0), TEXT, font=font)
    tw, th = r - l, b - t
    step_x, step_y = int(tw * 3.2), int(th * 4.2)

    side = int((w ** 2 + h ** 2) ** 0.5) + step_x * 2
    layer = Image.new("RGBA", (side, side), (0, 0, 0, 0))
    d = ImageDraw.Draw(layer)
    off = max(1, fs // 22)
    for row, y in enumerate(range(0, side, step_y)):
        x0 = -(step_x // 2) if row % 2 else 0
        for x in range(x0, side, step_x):
            d.text((x + off, y + off), TEXT, font=font, fill=SHADOW)
            d.text((x, y), TEXT, font=font, fill=FILL)
    layer = layer.rotate(ANGLE, resample=Image.BICUBIC)
    cx, cy = side // 2, side // 2
    layer = layer.crop((cx - w // 2, cy - h // 2, cx - w // 2 + w, cy - h // 2 + h))
    out = Image.alpha_composite(im.convert("RGBA"), layer)

    if not SIGN:
        return out.convert("RGB")
    sign = f"{text} 摄"
    sf = ImageFont.truetype(FONT, max(16, int(min(w, h) * SIGN_SIZE)))
    sd = ImageDraw.Draw(out)
    l, t, r, b = sd.textbbox((0, 0), sign, font=sf)
    pad = int(min(w, h) * 0.04)
    x, y = w - (r - l) - pad, h - (b - t) - pad - t
    sd.text((x, y), sign, font=sf, fill=SIGN_FILL, stroke_width=max(1, sf.size // 14), stroke_fill=SIGN_SHADOW)
    return out.convert("RGB")


def build(src, by=None):
    dst = OUT / src.parent.name / (src.stem + ".webp")
    rel = dst.relative_to(ROOT).as_posix()
    pid = owner_of(rel, by)
    people = photographers()
    if pid not in people:
        sys.exit(f"{rel}: unknown photographer {pid!r} - set \"by\" in albums.json or pass --by")
    dst.parent.mkdir(parents=True, exist_ok=True)
    watermark(load(src), people[pid]["mark"]).save(dst, "WEBP", quality=QUALITY, method=6)
    return dst, people[pid]["mark"]


def originals(only=None):
    for p in sorted(ORIG.glob("*/*")):
        if p.suffix.lower() in EXTS and (only is None or p.parent.name == only):
            yield p


def import_dir(src_dir, album):
    dest = ORIG / album
    dest.mkdir(parents=True, exist_ok=True)
    taken = [int(p.stem) for p in dest.iterdir() if p.stem.isdigit()]
    n = max(taken, default=0)
    added = []
    for p in sorted(Path(src_dir).iterdir()):
        if p.suffix.lower() not in EXTS or p.name.startswith("."):
            continue
        n += 1
        target = dest / f"{n:02d}{p.suffix.lower()}"
        shutil.copy2(p, target)
        added.append(target)
    return added


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--only", help="album folder name")
    ap.add_argument("--import", dest="imp", help="folder of new photos to add")
    ap.add_argument("--album", help="album folder name for --import")
    ap.add_argument("--by", help="photographer id (site.json) for --import")
    a = ap.parse_args()

    if a.imp:
        if not a.album:
            sys.exit("--import needs --album")
        srcs = import_dir(a.imp, a.album)
    else:
        srcs = list(originals(a.only))
    if not srcs:
        sys.exit("no originals found")
    for s in srcs:
        d, mark = build(s, a.by if a.imp else None)
        print(f"{s.relative_to(ROOT)} -> {d.relative_to(ROOT)}  [{mark}]  {d.stat().st_size // 1024} KB")


if __name__ == "__main__":
    main()

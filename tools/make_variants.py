#!/usr/bin/env python3
"""Make the day, night and lit-night images the dashboard needs from one aerial photo.

Usage:
  python3 make_variants.py my-house.jpg
  python3 make_variants.py my-house.jpg --footprint "400,90,630,486;247,257,400,487"
  python3 make_variants.py my-house.jpg --footprint "..." --sheen "293,279,413,371"

Writes house-day.jpg, house-night.jpg and house-night-lit.jpg into ../public/assets.

--footprint  Rectangles (x0,y0,x1,y1 in pixels of the image, separated by ;) that cover the roof.
             The lit-night image adds a warm glow around them. Without it, the lit image is
             simply the night image (the per-light glows from Home Assistant still work).
--sheen      One rectangle (e.g. solar panels) that gets a faint cool shine at night.
--width      Shrink large photos to this width (default 1600) so the page loads quickly.
"""
import argparse, os, sys
import numpy as np
from PIL import Image, ImageDraw, ImageFilter

def rects(text):
    out = []
    for part in (text or "").split(";"):
        part = part.strip()
        if part:
            x0, y0, x1, y1 = [float(v) for v in part.split(",")]
            out.append((x0, y0, x1, y1))
    return out

def mask(size, boxes, blur=0):
    m = Image.new("L", size, 0)
    d = ImageDraw.Draw(m)
    for b in boxes:
        d.rectangle(b, fill=255)
    return m.filter(ImageFilter.GaussianBlur(blur)) if blur else m

def night_grade(day, sheen_box):
    a = np.asarray(day).astype(np.float32) / 255.0
    lum = (0.2126 * a[..., 0] + 0.7152 * a[..., 1] + 0.0722 * a[..., 2])[..., None]
    a = a * 0.55 + lum * 0.45                      # desaturate a little
    a = a ** 1.55                                  # crush the midtones
    a = a * np.array([0.20, 0.30, 0.55])           # moonlit blue
    a += np.clip((lum - 0.45) * 1.6, 0, 1) * np.array([0.06, 0.09, 0.16])   # shine on bright metal
    a = a * 0.92 + np.array([0.012, 0.02, 0.045])  # lift blacks to deep navy
    h, w, _ = a.shape
    yy, xx = np.mgrid[0:h, 0:w]
    d = np.sqrt(((xx - w / 2) / (w / 2)) ** 2 + ((yy - h / 2) / (h / 2)) ** 2)
    a *= (1 - 0.28 * np.clip(d - 0.35, 0, 1))[..., None]                      # vignette
    if sheen_box:
        x0, y0, x1, y1 = [int(v) for v in sheen_box]
        a[y0:y1, x0:x1] += np.array([0.02, 0.05, 0.10])
    return np.clip(a, 0, 1)

def lit_grade(night, boxes, size):
    if not boxes:
        return night
    house = np.asarray(mask(size, boxes)).astype(np.float32) / 255
    wide = np.asarray(mask(size, boxes, 28)).astype(np.float32) / 255
    near = np.asarray(mask(size, boxes, 9)).astype(np.float32) / 255
    roof = np.asarray(mask(size, boxes, 3)).astype(np.float32) / 255
    ground = np.clip(wide * 0.9 + near * 0.5, 0, 1) * (1 - house)
    glow = ((ground * 0.5 + roof * 0.07)[..., None]) * np.array([1.0, 0.78, 0.48], dtype=np.float32)
    return 1 - (1 - night) * (1 - np.clip(glow, 0, 1))                         # screen blend

def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("photo")
    ap.add_argument("--out", default=os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "public", "assets"))
    ap.add_argument("--footprint", default="")
    ap.add_argument("--sheen", default="")
    ap.add_argument("--width", type=int, default=1600)
    args = ap.parse_args()

    day = Image.open(args.photo).convert("RGB")
    scale = 1.0
    if day.width > args.width:
        scale = args.width / day.width
        day = day.resize((args.width, round(day.height * scale)), Image.LANCZOS)
    boxes = [tuple(v * scale for v in b) for b in rects(args.footprint)]
    sheen = rects(args.sheen)
    sheen_box = tuple(v * scale for v in sheen[0]) if sheen else None

    night = night_grade(day, sheen_box)
    lit = lit_grade(night, boxes, day.size)
    os.makedirs(args.out, exist_ok=True)
    save = lambda arr, name: Image.fromarray((np.clip(arr, 0, 1) * 255).astype(np.uint8)).save(os.path.join(args.out, name), quality=90)
    day.save(os.path.join(args.out, "house-day.jpg"), quality=90)
    save(night, "house-night.jpg")
    save(lit, "house-night-lit.jpg")
    print("Wrote house-day.jpg, house-night.jpg and house-night-lit.jpg to", os.path.abspath(args.out))

if __name__ == "__main__":
    sys.exit(main())

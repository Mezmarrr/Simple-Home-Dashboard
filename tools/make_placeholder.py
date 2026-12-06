#!/usr/bin/env python3
"""Draw the synthetic demo house that ships with the project (so no real photo is included).

Run:  python3 make_placeholder.py   -> writes placeholder-house.png next to this file,
then:  python3 make_variants.py placeholder-house.png --footprint "..." --sheen "..."
(the exact command is printed at the end).
"""
import os, random
from PIL import Image, ImageDraw, ImageFilter

W, H = 1200, 750
random.seed(7)
img = Image.new("RGB", (W, H), (88, 134, 74))
d = ImageDraw.Draw(img)

# lawn texture
for _ in range(9000):
    x, y = random.randrange(W), random.randrange(H)
    g = random.randint(-14, 14)
    d.ellipse([x, y, x + 3, y + 3], fill=(88 + g, 134 + g, 74 + g // 2))
img = img.filter(ImageFilter.GaussianBlur(1.2)); d = ImageDraw.Draw(img)

# driveway and path
d.rectangle([0, 190, 560, 270], fill=(172, 172, 168))
d.rectangle([330, 270, 420, 330], fill=(150, 146, 138))

# house footprint (two overlapping rectangles) + carport
main = (560, 120, 870, 650)
wing = (340, 360, 560, 650)
port = (870, 260, 995, 640)

def shadow(box, off=22):
    x0, y0, x1, y1 = box
    sh = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    ImageDraw.Draw(sh).rectangle([x0 + off, y0 + off, x1 + off, y1 + off], fill=(0, 0, 0, 90))
    return sh.filter(ImageFilter.GaussianBlur(10))
for b in (main, wing, port):
    img.paste(shadow(b), (0, 0), shadow(b))
d = ImageDraw.Draw(img)

roof = (62, 66, 72)
d.rectangle(wing, fill=roof); d.rectangle(main, fill=roof)
for x in range(main[0] + 8, main[2], 11):
    d.line([x, main[1], x, main[3]], fill=(70, 74, 80), width=2)
for x in range(wing[0] + 8, wing[2], 11):
    d.line([x, wing[1], x, wing[3]], fill=(70, 74, 80), width=2)
# ridge lines
d.line([main[0], main[1], main[0] + 60, main[1] + 60], fill=(92, 96, 102), width=3)
d.line([main[2], main[1], main[2] - 60, main[1] + 60], fill=(92, 96, 102), width=3)
d.line([wing[0], wing[3], wing[0] + 70, wing[3] - 70], fill=(92, 96, 102), width=3)
# carport roof
d.rectangle(port, fill=(196, 199, 203))
for y in range(port[1] + 6, port[3], 14):
    d.line([port[0], y, port[2], y], fill=(222, 224, 227), width=3)
# solar panels
sp = (380, 395, 520, 500)
d.rectangle(sp, fill=(52, 78, 128))
for x in range(sp[0], sp[2] + 1, 35): d.line([x, sp[1], x, sp[3]], fill=(150, 170, 205), width=2)
for y in range(sp[1], sp[3] + 1, 35): d.line([sp[0], y, sp[2], y], fill=(150, 170, 205), width=2)
# rainwater tank + bins
d.ellipse([640, 668, 700, 728], fill=(205, 205, 200), outline=(150, 150, 146), width=3)
for i, c in enumerate([(200, 60, 50), (230, 200, 60), (60, 140, 70)]):
    d.rectangle([700 + i * 26, 30, 718 + i * 26, 54], fill=c)

# trees
tree = Image.new("RGBA", (W, H), (0, 0, 0, 0)); td = ImageDraw.Draw(tree)
for cx, cy, r in [(150, 520, 90), (260, 640, 70), (90, 380, 60), (1090, 160, 80), (1120, 560, 95), (1040, 700, 60)]:
    td.ellipse([cx - r, cy - r, cx + r, cy + r], fill=(40, 88, 44, 235))
    td.ellipse([cx - r // 2, cy - r // 2, cx + r // 2, cy + r // 2], fill=(58, 112, 58, 235))
img.paste(tree.filter(ImageFilter.GaussianBlur(2)), (0, 0), tree.filter(ImageFilter.GaussianBlur(2)))

out = os.path.join(os.path.dirname(os.path.abspath(__file__)), "placeholder-house.png")
img.save(out)
print("Wrote", out)
print('python3 make_variants.py placeholder-house.png --footprint "560,120,870,650;340,360,560,650" --sheen "380,395,520,500"')

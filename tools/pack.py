"""Trims the chosen paintings, gives them all the same paper, and makes the page's copies:
public/cards/NN.webp, small ones in public/cards/small/, and art/pack.jpg with all of them. Needs Pillow and numpy.

    python3 tools/pack.py                 the chosen ones, from art/picked.json
    python3 tools/pack.py --look SEED     only a sheet of one seed's paintings, to look at: art/raw/sheet-SEED.jpg

The paper was painted a little different on each card. Its colour is read from a band near the edges, and the
whole picture is scaled so that all of them match.
"""
import json, os, sys

import numpy as np
from PIL import Image, ImageDraw, ImageFont, ImageOps

HERE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
RAW, OUT = os.path.join(HERE, "art", "raw"), os.path.join(HERE, "public", "cards")
PAPER, SIZE, SMALL, TRIM = np.array([240, 233, 214.]), (720, 1040), (240, 347), 0.045
CARDS = [*range(1, 37), "back"]


def card(name, seed, trim=TRIM):
    im = Image.open(os.path.join(RAW, f"{name:02d}-{seed}.png" if name != "back" else f"back-{seed}.png")).convert("RGB")
    w, h = im.size
    im = ImageOps.fit(im.crop((round(w * trim), round(h * trim), round(w * (1 - trim)), round(h * (1 - trim)))), SIZE, Image.LANCZOS)
    if name == "back":
        return im
    a = np.asarray(im).astype(float)
    band = np.concatenate([a[:60].reshape(-1, 3), a[:, :45].reshape(-1, 3), a[:, -45:].reshape(-1, 3)])
    return Image.fromarray(np.clip(a * (PAPER / np.median(band, axis=0)), 0, 255).astype("uint8"))


def sheet(ims, path, across=9, size=(200, 289)):
    font = ImageFont.load_default(16)
    m = Image.new("RGB", (across * (size[0] + 8) + 8, -(-len(ims) // across) * (size[1] + 30) + 8), (28, 34, 32))
    pen = ImageDraw.Draw(m)
    for i, (n, im) in enumerate(ims):
        x, y = 8 + i % across * (size[0] + 8), 8 + i // across * (size[1] + 30)
        m.paste(im.resize(size, Image.LANCZOS), (x, y))
        pen.text((x + 2, y + size[1] + 4), str(n), fill=(230, 222, 200), font=font)
    m.save(path, quality=88)


if __name__ == "__main__":
    if sys.argv[1:2] == ["--look"]:
        s = sys.argv[2]
        there = [c for c in CARDS if os.path.exists(os.path.join(RAW, f"{c:02d}-{s}.png" if c != "back" else f"back-{s}.png"))]
        sheet([(c, card(c, s)) for c in there], os.path.join(RAW, f"sheet-{s}.jpg"))
        sys.exit(print(len(there), "cards"))
    picked = json.load(open(os.path.join(HERE, "art", "picked.json")))
    os.makedirs(os.path.join(OUT, "small"), exist_ok=True)
    ims = []
    for c in CARDS:
        im = card(c, picked["seeds"][str(c)], picked.get("trim", {}).get(str(c), TRIM))
        f = f"{c:02d}.webp" if c != "back" else "back.webp"
        im.save(os.path.join(OUT, f), quality=82, method=6)
        im.resize(SMALL, Image.LANCZOS).save(os.path.join(OUT, "small", f), quality=78, method=6)
        ims.append((c, im))
    sheet(ims[:36], os.path.join(HERE, "art", "pack.jpg"))
    print(len(ims), "cards")

"""Trims the chosen paintings, gives them all the same paper, and makes the page's copies:
public/cards/NN.webp, small ones in public/cards/small/, and art/pack.jpg with all of them. Needs Pillow and numpy.

    python3 tools/pack.py                 the chosen ones, from art/picked.json
    python3 tools/pack.py --look SEED     only a sheet of one seed's paintings, to look at: art/raw/sheet-SEED.jpg

The paper was painted a little different on each card. Its colour is read from a band near the edges, and the
whole picture is scaled so that all of them match. The back is put together here, from the Clover and the
Anchor of the pack: the painted ones had clovers with three leaves.
"""
import json, math, os, sys

import numpy as np
from PIL import Image, ImageChops, ImageDraw, ImageFilter, ImageFont, ImageOps

HERE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
RAW, OUT = os.path.join(HERE, "art", "raw"), os.path.join(HERE, "public", "cards")
PAPER, SIZE, SMALL, TRIM = np.array([240, 233, 214.]), (720, 1040), (240, 347), 0.056
CARDS = [*range(1, 37), "back"]


def flat(name, seed):
    """The painting without its outer edge, on paper of the pack's colour, and a mask of what is not paper."""
    im = Image.open(os.path.join(RAW, f"{name:02d}-{seed}.png")).convert("RGB")
    w, h = im.size
    a = np.asarray(im.crop((round(w * TRIM), round(h * TRIM), round(w * (1 - TRIM)), round(h * (1 - TRIM))))).astype(float)
    band = np.concatenate([a[:60].reshape(-1, 3), a[:, :45].reshape(-1, 3), a[:, -45:].reshape(-1, 3)])
    a = np.clip(a * (PAPER / np.median(band, axis=0)), 0, 255)
    away = Image.fromarray((np.abs(a - PAPER).max(axis=2)).clip(0, 255).astype("uint8")).filter(ImageFilter.BoxBlur(4))
    return Image.fromarray(a.astype("uint8")), np.asarray(away) > 26


def card(name, seed):
    """Cut so that the thing on it is in the middle and as large as the others, as far as the painting allows."""
    im, ink = flat(name, seed)
    rows, columns = np.where(ink.mean(axis=1) > 0.012)[0], np.where(ink.mean(axis=0) > 0.012)[0]
    x0, x1, y0, y1 = columns[0], columns[-1], rows[0], rows[-1]
    shape = SIZE[0] / SIZE[1]
    tall = max((y1 - y0) / 0.80, (x1 - x0) / 0.82 / shape, im.height / 1.6)
    tall = min(tall, im.height, im.width / shape)
    wide = tall * shape
    x = min(max((x0 + x1 - wide) / 2, 0), im.width - wide)
    y = min(max((y0 + y1 - tall) / 2, 0), im.height - tall)
    return im.crop((round(x), round(y), round(x + wide), round(y + tall))).resize(SIZE, Image.LANCZOS)


GREEN, CREAM = np.array([22, 74, 66.]), PAPER


def stamp(im, ink, high):
    """A small copy of a painting, cut out, in the back's cream: (picture of how much cream, 0 to 255)"""
    rows, columns = np.where(ink.mean(axis=1) > 0.012)[0], np.where(ink.mean(axis=0) > 0.012)[0]
    box = (columns[0], rows[0], columns[-1], rows[-1])
    solid = ImageOps.autocontrast(im.convert("L").crop(box), cutoff=2)
    a = np.asarray(solid).astype(float) * 0.55 + 115
    solid = Image.fromarray((ink[box[1]:box[3], box[0]:box[2]] * 255).astype("uint8")).filter(ImageFilter.MaxFilter(15)).filter(ImageFilter.MinFilter(15))
    a[np.asarray(solid) < 128] = 0              # with the pale spots inside filled in
    m = Image.fromarray(a.astype("uint8"))
    return m.resize((round(m.width * high / m.height), high), Image.LANCZOS)


def star(size, points, thin):
    """A star with facets, light on one side of each point and dark on the other, like a compass rose."""
    n = size * 4
    m = Image.new("L", (n, n), 0)
    pen, c = ImageDraw.Draw(m), n / 2
    at = lambda angle, r: (c + r * math.sin(angle), c - r * math.cos(angle))
    for long in (False, True):
        for k in range(points):
            if (k % 2 == 0) != long:
                continue
            t, r = 2 * math.pi * k / points, c * (0.98 if long else 0.62)
            for side, tone in ((-1, 245), (1, 120)):
                pen.polygon([(c, c), at(t, r), at(t + side * math.pi / points, c * thin)], fill=tone)
    return m.resize((size, size), Image.LANCZOS)


def back(picked):
    """The pack's own clover and anchor in rows, and a compass rose in the middle, cream on sea green. The same either way up."""
    w, h = SIZE
    clover, anchor, dot = stamp(*flat(2, picked["2"]), 74), stamp(*flat(35, picked["35"]), 74), star(26, 8, 0.3)
    m = Image.new("L", (w, h // 2), 0)
    put = lambda s, x, y: m.paste(ImageChops.lighter(m.crop((x - s.width // 2, y - s.height // 2, x - s.width // 2 + s.width, y - s.height // 2 + s.height)), s), (x - s.width // 2, y - s.height // 2))
    dx, dy, r = 104, 92, 176
    for row in range(5):
        for c in range(-2, 3):
            x, y = w // 2 + c * dx, 104 + row * dy
            if math.hypot(x - w / 2, y - h / 2) < r + 52:
                continue                        # the compass is there
            if (c + row) % 2:
                put(dot, x, y)
            else:
                put(anchor if row % 2 else clover, x, y)
    whole = Image.new("L", (w, h), 0)
    whole.paste(m, (0, 0))
    whole.paste(m.rotate(180), (0, h - h // 2))
    big = Image.new("L", (w * 3, h * 3), 0)     # the lines are drawn three times as large, so that they come out smooth
    pen = ImageDraw.Draw(big)
    for inset, line in ((30, 5), (42, 2)):
        pen.rectangle([3 * v for v in (inset, inset, w - inset, h - inset)], outline=225, width=line * 3)
    for ring, line in ((r, 5), (r - 13, 2)):
        pen.ellipse([3 * v for v in (w // 2 - ring, h // 2 - ring, w // 2 + ring, h // 2 + ring)], outline=225, width=line * 3)
    whole = ImageChops.lighter(whole, big.resize((w, h), Image.LANCZOS))
    rose = star(300, 16, 0.2)
    whole.paste(ImageChops.lighter(whole.crop((w // 2 - 150, h // 2 - 150, w // 2 + 150, h // 2 + 150)), rose), (w // 2 - 150, h // 2 - 150))
    # a little unevenness, as if a plate had been inked by hand
    grain = np.asarray(Image.fromarray(np.random.default_rng(36).integers(0, 256, (h, w), dtype="uint8")).filter(ImageFilter.GaussianBlur(1.2))).astype(float) - 128
    a = (np.asarray(whole).astype(float) / 255)[..., None]
    return Image.fromarray(np.clip(GREEN + (CREAM - GREEN) * a + grain[..., None] * 0.35, 0, 255).astype("uint8"))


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
        there = [c for c in range(1, 37) if os.path.exists(os.path.join(RAW, f"{c:02d}-{s}.png"))]
        sheet([(c, card(c, s)) for c in there], os.path.join(RAW, f"sheet-{s}.jpg"))
        sys.exit(print(len(there), "cards"))
    picked = json.load(open(os.path.join(HERE, "art", "picked.json")))
    os.makedirs(os.path.join(OUT, "small"), exist_ok=True)
    ims = []
    for c in CARDS:
        im = back(picked) if c == "back" else card(c, picked[str(c)])
        f = f"{c:02d}.webp" if c != "back" else "back.webp"
        im.save(os.path.join(OUT, f), quality=82, method=6)
        im.resize(SMALL, Image.LANCZOS).save(os.path.join(OUT, "small", f), quality=78, method=6)
        ims.append((c, im))
    sheet(ims[:36], os.path.join(HERE, "art", "pack.jpg"))
    print(len(ims), "cards")

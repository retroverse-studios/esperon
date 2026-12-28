#!/usr/bin/env python3
"""The painted pack to print and cut out.

    python3 tools/sheets.py

Writes public/print/esperon-pack-a4.pdf and esperon-pack-letter.pdf: eight fronts, then their backs, five times. And
public/art/print.webp, a small picture of the first sheet for the front page.

A card is 70 by 100 mm, a little under A7, so A7 sleeves fit it. On US Letter it is 66 by 94.3. The cartridge's own pack
and ARCANON's are the same size. The backs are in the same places whichever way the paper is turned over, and look the
same upside down. From 36 there is room for four more, and those say how to read the cards and how to play.

A name has its number, and what the card does in the dice game, from src/core/words.json. The program stops if a sheet
is missing, if a card's words are not on it, or if the words
of an extra card do not fit, or if the code on the last one does not open the site.
Needs Pillow, OpenCV, Chrome, pdftoppm and pdftotext, `pnpm install` for the fonts, and the cartridge's folder beside this one.
"""
import os, subprocess, sys, tempfile
from concurrent.futures import ThreadPoolExecutor

from PIL import Image

import book

HERE, CHROME, esc = book.ROOT, book.CHROME, book.esc
sys.path.insert(0, os.path.join(os.path.dirname(HERE), "esperon-2600", "tools"))
import qr       # noqa: E402

SHEETS = {"a4": (297, 210, 70, 100), "letter": (279.4, 215.9, 66, 94.3)}      # across, down, and a card
ADDRESS = "HTTPS://ESPERON.RETROVERSE.STUDIO/"
CARDS = book.CARDS
FONTS = (("Fell", "im-fell-dw-pica/files/im-fell-dw-pica-latin-400-normal.woff2", 400), ("Sans", "alegreya-sans/files/alegreya-sans-latin-400-normal.woff2", 400), ("Sans", "alegreya-sans/files/alegreya-sans-latin-700-normal.woff2", 700))


def does(c):
    """What a card does in the game, short enough for one line"""
    pay, go = c["game"]["pay"], c["game"]["go"]
    out = [f"Pay {-pay}"] if pay < 0 else [f"Take {pay}"] if pay else []
    if go:
        out.append({"wait": "Wait here", "heart": "On to 28 or 29", "win": "The pot is yours"}.get(go) or (f"On to {go}" if go > c["number"] else f"Back to {go}"))
    return ". ".join(out)


def code():
    rows = qr.code(3, qr.alnum(ADDRESS))
    n = len(rows)
    return f'<svg class="qr" viewBox="-4 -4 {n + 8} {n + 8}"><path d="' + "".join(f"M{x} {y}h1v1h-1z" for y, r in enumerate(rows) for x, v in enumerate(r) if v) + '"/></svg>'


DIE = '<svg class="die" viewBox="0 0 24 24"><rect x="1" y="1" width="22" height="22" rx="4"/><circle cx="7" cy="7" r="2.300"/><circle cx="12" cy="12" r="2.300"/><circle cx="17" cy="17" r="2.300"/></svg>'
WORDS = {c["number"]: c for c in CARDS}
SAYS = lambda a, b: esc(f'{WORDS[a]["thing"]} {WORDS[b]["colour"]}')


def extras(art):
    two = lambda a, b: f'<p class="two"><img src="{art[a]}"><img src="{art[b]}"></p><p class="says">{SAYS(a, b)}</p>'
    nine = "".join(f'<i class="{k}">{t}</i>' for k, t in zip("past mind mind past me next why why next".split(), ("", "1", "", "1", "You", "1", "", "1", "")))
    return [
        f'<h1>How to read them</h1><p>Turn over two cards. The first is the thing. The second says what sort.</p>{two(27, 14)}<p>Turn them round, and it changes.</p>{two(14, 27)}<p>Three in a row are two pairs.</p>',
        f'<h1>The square of nine</h1><p>The middle card is you. Read the pairs round it, and in each the card marked 1 comes first.</p><div class="nine">{nine}</div><p class="key"><b class="past"></b>The past <b class="mind"></b>On your mind<br><b class="why"></b>The reason why <b class="next"></b>What is next</p><p><b>All 36?</b> Be the Gentleman or the Lady. Lay six rows of six, and read round your card.</p>',
        "<h1>The Game of Hope</h1><p>For two or more, with two dice, and 16 coins each. Lay the cards from 1 to 36, in six rows of six. Put 6 coins each in the pot, and a counter each on the Rider.</p><p><b>Throw,</b> and move by one die or by both. Do what the card says beside its little die.</p><p><b>Wait here:</b> you need a double, or somebody else landing there. After two throws you are free.</p><p><b>To win,</b> reach the Anchor, 35. Past 36 you count back, and the Anchor does not count that way.</p>",
        f"<h1>ESPERON</h1><p>What did they say? Type in your cards, and read them at</p><p><b>esperon.retroverse.studio</b></p>{code()}<p>The beginner’s book is there too.</p><p>It is for fun, and it predicts nothing.</p><p class=\"how\">Made by RetroVerse Studios with the help of generative AI models, which painted the pictures. CC BY-NC-SA 4.0.</p>",
    ]


def sheets(size, art, out):
    pw, ph, cw, ch = SHEETS[size]
    k = cw / 70                                             # everything on a card, to its size
    mx, my = (pw - 4 * cw) / 2, (ph - 2 * ch) / 2
    fronts = [f'<img class="paint" src="{art[c["number"]]}"><p class="name"><span>{c["number"]}</span> {esc(c["name"])}</p>' + (f'<p class="does">{DIE}{does(c)}</p>' if does(c) else "") for c in CARDS]
    fronts += [f'<div class="say">{t}</div>' for t in extras(art)]

    def sheet(inside):
        h = "<section>" + "".join(f'<div class="card" style="left:{mx + n % 4 * cw}mm;top:{my + n // 4 * ch}mm">{c}</div>' for n, c in enumerate(inside))
        cut = lambda x, y, w, t: f'<i class="cut" style="left:{x}mm;top:{y}mm;width:{w}mm;height:{t}mm"></i>'       # in the margins only
        for x in range(5):
            h += "".join(cut(mx + x * cw - .05, y, .1, my - .6) for y in (0, ph - my + .6))
        for y in range(3):
            h += "".join(cut(x, my + y * ch - .05, mx - .6, .1) for x in (0, pw - mx + .6))
        return h + "</section>"
    face = "".join(f"@font-face {{ font-family:{n}; font-weight:{w}; src:url({book.data(open(os.path.join(HERE, 'node_modules/@fontsource', p), 'rb').read(), 'font/woff2')}); }}" for n, p, w in FONTS)
    text = f"""<!doctype html><html lang="en"><meta charset="utf-8"><title>ESPERON: the pack to print</title><style>{face} @page {{ size:{pw}mm {ph}mm; margin:0; }} body {{ margin:0; color:#17292a; -webkit-print-color-adjust:exact; }}
section {{ position:relative; width:{pw}mm; height:{ph}mm; overflow:hidden; break-after:page; }} section:last-child {{ break-after:auto; }} p, h1 {{ margin:0; }}
.card {{ position:absolute; box-sizing:border-box; width:{cw}mm; height:{ch}mm; padding-top:{3.4 * k}mm; text-align:center; overflow:hidden; }}
.paint {{ display:block; margin:0 auto; width:{57.5 * k}mm; height:{57.5 * k * 1040 / 720}mm; outline:.15mm solid #93aaab; }}
.name {{ font:{4.9 * k}mm/1 Fell; margin-top:{1.7 * k}mm; }} .name span {{ color:#97231b; }} .does {{ font:{3.1 * k}mm/1 Sans; margin-top:{.9 * k}mm; color:#3d5253; }} .does .die {{ width:{2.7 * k}mm; margin-right:{1 * k}mm; vertical-align:-.12em; }} .die rect {{ fill:none; stroke:#3d5253; stroke-width:2; }} .die circle {{ fill:#3d5253; }}
.behind {{ display:block; margin:{1.6 * k}mm auto 0; width:{62 * k}mm; height:{90 * k}mm; }}
.say {{ font:{3.65 * k}mm/1.3 Sans; padding:{2 * k}mm {6 * k}mm; }} .say h1 {{ font:{6.6 * k}mm/1.1 Fell; color:#97231b; margin-bottom:{2.4 * k}mm; }} .say p {{ margin-bottom:{1.9 * k}mm; }} .say .how {{ font-size:{2.7 * k}mm; line-height:1.25; }}
.two {{ display:flex; justify-content:center; gap:{1 * k}mm; }} .two img {{ width:{14 * k}mm; outline:.15mm solid #93aaab; }} .say .says {{ font:{4.3 * k}mm/1.1 Fell; }}
.nine {{ display:grid; grid-template-columns:repeat(3,{10 * k}mm); gap:{1 * k}mm; justify-content:center; margin:0 0 {2 * k}mm; }} .nine i {{ font:{3.4 * k}mm/{12.5 * k}mm Sans; height:{12.5 * k}mm; border-radius:.6mm; }}
.past {{ background:#9dbfe0; }} .mind {{ background:#cfa9d8; }} .why {{ background:#edc04c; }} .next {{ background:#9ccb85; }} .me {{ background:#97231b; color:#fff; }} .key b {{ display:inline-block; width:{3 * k}mm; height:{3 * k}mm; border-radius:.4mm; margin:0 {1 * k}mm 0 {1.5 * k}mm; vertical-align:-.1em; }}
.qr {{ display:block; width:{31 * k}mm; margin:0 auto {1.6 * k}mm; shape-rendering:crispEdges; }} .cut {{ position:absolute; background:#777; }}</style>"""
    behind = f'<img class="behind" src="{art["back"]}">'
    for at in range(0, 40, 8):
        text += sheet(fronts[at:at + 8]) + sheet([behind] * 8)
    with tempfile.TemporaryDirectory() as tmp:
        src, new = os.path.join(tmp, "page.html"), os.path.join(tmp, "new.pdf")
        open(src, "w", encoding="utf8").write(text)
        subprocess.run([CHROME, "--headless=new", "--disable-gpu", "--no-pdf-header-footer", f"--user-data-dir={tmp}/p", f"--print-to-pdf={new}", "file://" + src], check=True, capture_output=True, timeout=110)
        pages = subprocess.run(["pdftotext", new, "-"], capture_output=True, text=True, check=True).stdout.split("\f")[:-1]
        assert len(pages) == 10, f"{len(pages)} pages"
        for i, c in enumerate(CARDS):
            on = " ".join(pages[i // 8 * 2].split())
            assert f'{c["number"]} {c["name"]}' in on.replace("\u2019", "'") and does(c) in on, (size, c["name"])
        import cv2
        subprocess.run(["pdftoppm", "-r", "150", "-f", "9", "-l", "9", "-png", "-singlefile", new, tmp + "/last"], check=True)
        read = cv2.QRCodeDetector().detectAndDecode(cv2.imread(tmp + "/last.png"))[0]
        assert read == ADDRESS, f"the code says {read!r}"
        last = Image.open(tmp + "/last.png").convert("L")
        for x in range(4):                                  # what is too long for one of these runs into the cut
            px = lambda v: round(v / 25.4 * 150)
            foot = last.crop((px(mx + x * cw + 1), px(my + 2 * ch - 3.4 * k), px(mx + (x + 1) * cw - 1), px(my + 2 * ch - .5)))
            assert foot.getextrema()[0] > 200, (size, "the words on extra card", x + 1, "do not fit")
        if size == "a4":
            subprocess.run(["pdftoppm", "-r", "110", "-f", "1", "-l", "1", "-png", "-singlefile", new, tmp + "/first"], check=True)
            Image.open(tmp + "/first.png").convert("RGB").save(os.path.join(HERE, "public", "art", "print.webp"), quality=80, method=6)
        os.replace(new, out) if os.stat(tmp).st_dev == os.stat(os.path.dirname(out)).st_dev else open(out, "wb").write(open(new, "rb").read())
    print(os.path.relpath(out, HERE), f"{os.path.getsize(out) / 1e6:.1f} MB")


if __name__ == "__main__":
    folder = os.path.join(HERE, "public", "print")
    os.makedirs(folder, exist_ok=True)
    art = {n: book.jpeg(Image.open(os.path.join(HERE, "public", "cards", f"{n:02d}.webp" if n != "back" else "back.webp")), 84) for n in [*range(1, 37), "back"]}
    with ThreadPoolExecutor(2) as both:
        list(both.map(lambda s: sheets(s, art, os.path.join(folder, f"esperon-pack-{s}.pdf")), SHEETS))

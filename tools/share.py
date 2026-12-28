"""The picture that a shared link shows: three cards on the table's blue, and the name. Run it after pack.py."""
import os
from PIL import Image, ImageDraw, ImageFilter, ImageFont

HERE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
W, H, S = 1200, 630, 2
FONT = os.path.join(HERE, "node_modules", "@fontsource", "im-fell-dw-pica", "files", "im-fell-dw-pica-latin-400-normal.woff2")   # needs pnpm install
m = Image.new("RGB", (W * S, H * S), (196, 212, 213))
for n, x, y, turn in ((3, 640, 330, 7), (27, 815, 312, 0), (14, 995, 330, -7)):
    c = Image.open(os.path.join(HERE, "public", "cards", f"{n:02d}.webp")).convert("RGB").resize((290 * S, 419 * S), Image.LANCZOS)
    edge = Image.new("L", c.size, 0)
    ImageDraw.Draw(edge).rounded_rectangle((0, 0, c.width - 1, c.height - 1), 13 * S, fill=255)
    c.putalpha(edge)
    c = c.rotate(turn, Image.BICUBIC, expand=True)
    at = (x * S - c.width // 2, y * S - c.height // 2)
    dark = Image.new("L", m.size, 0)
    dark.paste(c.getchannel("A").point(lambda v: v * 0.45), (at[0], at[1] + 10 * S))
    m.paste((23, 41, 42), (0, 0), dark.filter(ImageFilter.GaussianBlur(9 * S)))
    m.paste(c, at, c)
pen = ImageDraw.Draw(m)
f = lambda size: ImageFont.truetype(FONT, size * S)
pen.text((64 * S, 214 * S), "ESPERON", font=f(82), fill=(23, 41, 42))
pen.text((66 * S, 322 * S), "Two cards", font=f(46), fill=(23, 41, 42))
pen.text((66 * S, 374 * S), "make a sentence", font=f(46), fill=(23, 41, 42))
m.resize((W, H), Image.LANCZOS).save(os.path.join(HERE, "public", "art", "card.jpg"), quality=88)

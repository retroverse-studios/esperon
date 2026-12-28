"""The beginner's book: how to read the cards, and all 36 of them, each painting facing its words.

    python3 tools/book.py               writes public/esperon-book.pdf (96 pages of A5) and public/art/book.webp

The words about the cards are in words/cards.txt and src/core/words.json (run tools/words.py first), and the rest are here.
Needs Pillow, pypdf, Chrome (set CHROME to its path if it is elsewhere), pdftotext, pdftoppm, and `pnpm install` for the fonts.
It fails if a page does not fit, if a card's words are not all on its page, or if a page number in the text is wrong.
"""
import base64, html, io, json, os, re, subprocess, sys, tempfile

from PIL import Image
from pypdf import PdfReader, PdfWriter

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, "public", "esperon-book.pdf")
CHROME = os.environ.get("CHROME", "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome")
CARDS = json.load(open(os.path.join(ROOT, "src", "core", "words.json"), encoding="utf8"))["cards"]
C = lambda n: CARDS[n - 1]
PAGES = 96
PAGE = lambda n: 2 * n + 17             # where the words of a card are. Its painting is on the page before, facing them
# the pages that the text sends people to: id, the page, the heading
AT = {"start": 3, "pairs": 4, "ask": 6, "first": 7, "stuck": 8, "three": 9, "nine": 10, "whole": 12, "all": 14, "hard": 15, "handfuls": 16, "table": 90, "old": 92, "own": 94}
HANDFULS = [("Somebody", "People, and animals that stand for them.", (13, 28, 29, 18, 15, 14, 7)), ("Somewhere", "Places. Ask what goes on there.", (4, 19, 20, 21, 22)),
            ("News and talk", "Something is being said.", (1, 27, 12, 26, 11)), ("Good things", "You can be pleased to see these.", (2, 9, 16, 24, 31, 32, 33, 34)),
            ("Things that last", "They take their time.", (5, 25, 30, 35)), ("Changes", "It was one way, and now it is another.", (3, 17, 10, 8)), ("Troubles", "None of them is for ever.", (6, 23, 36))]
assert sorted(n for h in HANDFULS for n in h[2]) == list(range(1, 37))
NINE = [5, 13, 3, 23, 4, 20, 34, 25, 31]   # the whole reading, as the cards lie. The House is in the middle
KIND = ["past", "mind", "mind", "past", "you", "next", "why", "why", "next"]


def esc(t):
    """Straight quotes in the files, printers' quotes on the page."""
    return html.escape(re.sub(r'(^|[\s(])"', r"\1“", t).replace('"', "”").replace("'", "’"), quote=False)


def data(b, kind):
    return f"data:{kind};base64," + base64.b64encode(b).decode()


def jpeg(im, quality=86):
    b = io.BytesIO()
    im.convert("RGB").save(b, "JPEG", quality=quality, optimize=True)
    return data(b.getvalue(), "image/jpeg")


def picture(name, wide=None):
    im = Image.open(os.path.join(ROOT, "public", "cards", name + ".webp"))
    return jpeg(im.resize((wide, round(wide * im.height / im.width)), Image.LANCZOS) if wide else im)


the = lambda n: "the" + C(n)["name"][3:]
pair = lambda a, b: esc(f"{C(a)['thing']} {C(b)['colour']}")
pic = lambda n, c="": f'<b class="c c{n} {c}"></b>'       # a small card. The picture is in the style, once
two = lambda a, b: f'<span class="pair">{pic(a)}{pic(b)}</span>'
see = lambda i, text: f'<a href="#{i}">{text}</a>, page {AT[i]}'
link = lambda n: f'<a href="#c{n}">{C(n)["name"]}</a>'


def card(n):
    c = C(n)
    pairs = "".join(f'<li>{two(*p["cards"])}<div><b>{pair(*p["cards"])}</b><p>{esc(p["says"])}</p></div></li>' for p in c["pairs"])
    return f"""<section class="plate"><img src="{picture(f'{n:02d}')}" alt="{esc(c['name'])}"></section>
<section class="card" id="c{n}"><h2><small>{n}</small> {c['name']}</h2><p class="means">{esc(c['means'])}</p>
<p>{esc(c['more'])}</p>
<dl><div><dt>First in a pair</dt><dd>{esc(c['first'])}</dd></div><div><dt>Second in a pair</dt><dd>{esc(c['second'])}</dd></div></dl>
<ul class="worked">{pairs}</ul>
<p class="apart"><span>Easily mixed up.</span> {esc(c['apart'])}</p><p class="apart"><span>If you want something to do:</span> {esc(c['tries'])}</p></section>"""


def square(cards, small=False):
    return f'<div class="square{" small" if small else ""}">' + "".join(f'<div class="{k}">{pic(n)}</div>' for n, k in zip(cards, KIND)) + "</div>"


def plan():
    word = {0: "the corner", 1: "above", 2: "the corner", 3: "left", 4: "you", 5: "right", 6: "the corner", 7: "below", 8: "the corner"}
    return '<div class="square plan">' + "".join(f'<div class="{k}">{word[i]}</div>' for i, k in enumerate(KIND)) + "</div>"


def six():
    near = {(r, c): KIND[(r - 1) * 3 + c - 2] for r in (1, 2, 3) for c in (2, 3, 4)}
    return '<div class="six">' + "".join(f'<i class="{near.get((r, c), "")}"></i>' for r in range(6) for c in range(6)) + "</div>"


def table(cards):
    return '<table><thead><tr><th></th><th>The card</th><th>First</th><th>Second</th></tr></thead><tbody>' + "".join(
        f'<tr><td>{n}</td><th><a href="#c{n}">{C(n)["name"][4:]}</a></th><td>{esc(C(n)["thing"])}</td><td>{esc(C(n)["colour"])}</td></tr>' for n in cards) + "</tbody></table>"


def handful(i):
    name, what, cards = HANDFULS[i]
    return f'<div class="handful"><h3>{name}</h3><p>{what}</p><ul>' + "".join(f'<li><a href="#c{n}">{pic(n)}<span>{C(n)["name"][4:]}</span></a></li>' for n in cards) + "</ul></div>"


def page():
    font = lambda pack, f: data(open(os.path.join(ROOT, "node_modules", "@fontsource", pack, "files", f), "rb").read(), "font/woff2")
    small = "".join(f'.c{n}{{background-image:url({picture(f"{n:02d}", 190)})}}' for n in range(1, 37))
    told = [("past", "The past", 23, 5, "The room has been filling up for years, a box at a time."), ("mind", "On your mind", 13, 3, "You are thinking of the niece, who is starting out and coming from a long way off."),
            ("why", "The reason why", 25, 34, "You said she could stay. It was a real promise, and it is worth something to both of you."), ("next", "What is next", 20, 31, "It looks like a room with people in it, and the curtains open.")]
    lines = "".join(f'<li class="{k}"><h3>{n}</h3><p><b>{pair(a, b)}</b> <small>{C(a)["name"]}, then {the(b)}</small></p><p>{t}</p></li>' for k, n, a, b, t in told)
    form = lambda rows: '<div class="mine"><p>Date <u></u> What I asked <u class="long"></u></p>' + "".join(f"<p>{r} <u class='mid'></u> then <u class='mid'></u></p>" for r in rows) + '<p>What I made of it</p><p><u class="full"></u></p><p><u class="full"></u></p></div>'
    return f"""<!doctype html><html lang="en"><meta charset="utf-8"><title>ESPERON: a beginner’s book of the 36 cards</title><style>
@font-face {{ font-family: Fell; src: url({font("im-fell-dw-pica", "im-fell-dw-pica-latin-400-normal.woff2")}); }}
@font-face {{ font-family: Sans; src: url({font("alegreya-sans", "alegreya-sans-latin-400-normal.woff2")}); }}
@font-face {{ font-family: Sans; font-weight: 700; src: url({font("alegreya-sans", "alegreya-sans-latin-700-normal.woff2")}); }}
@page {{ size: 148mm 210mm; margin: 13mm 13mm 14mm; @bottom-center {{ content: counter(page); font: 10pt Sans, sans-serif; color: #97231b; }} }}
@page bare {{ margin: 0; @bottom-center {{ content: none; }} }}
* {{ box-sizing: border-box; -webkit-print-color-adjust: exact; print-color-adjust: exact; }}
body {{ margin: 0; font: 11.6pt/1.4 Sans, sans-serif; color: #17292a; }}
section {{ break-after: page; }} section:last-child {{ break-after: auto; }}
h1, h2, h3, .means, .worked b, .told b, .eg b, .handful h3 {{ font-family: Fell, serif; font-weight: 400; }}
h2 {{ font-size: 24pt; line-height: 1.05; margin: 0 0 4mm; }} h3 {{ font-size: 14.5pt; line-height: 1.15; margin: 4.5mm 0 1mm; }}
p {{ margin: 0 0 2.4mm; }} a {{ color: inherit; text-underline-offset: 0.16em; }} img {{ display: block; }} ol, ul {{ margin: 0 0 3mm; padding-left: 5mm; }} li {{ margin-bottom: 1.6mm; }} ul.eg, .worked, .told, .handful ul {{ list-style: none; padding: 0; }}
.c {{ display: block; aspect-ratio: 720 / 1040; background-size: cover; border-radius: 4.5% / 3.1%; box-shadow: inset 0 0 0 0.15mm #93aaab; }} {small}
.pair {{ display: grid; grid-template-columns: 1fr 1fr; gap: 1mm; }}
.cover, .plate {{ page: bare; height: 210mm; position: relative; overflow: hidden; }} .plate img {{ position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; }}
.cover {{ background: #c4d4d5; text-align: center; }} .cover h1 {{ font-size: 50pt; line-height: 1; letter-spacing: 0.08em; margin: 17mm -0.08em 3mm 0; }} .cover p {{ font: 17pt/1.2 Fell, serif; margin: 0; }}
.cover img {{ position: absolute; width: 71mm; border-radius: 4.5% / 3.1%; box-shadow: 0 1.5mm 5mm rgb(23 41 42 / 0.45); }}
.eg li {{ display: grid; grid-template-columns: 46mm 1fr; gap: 6mm; align-items: center; margin-bottom: 5mm; }} #first .eg li {{ grid-template-columns: 33mm 1fr; }} .eg b {{ display: block; text-wrap: balance; font-size: 17pt; line-height: 1.12; margin-bottom: 0.8mm; }} .eg p {{ margin: 0; }}
.contents {{ list-style: none; padding: 0; }} .contents li {{ margin: 0; }} .contents a {{ display: flex; justify-content: space-between; text-decoration: none; padding: 1.25mm 0; border-bottom: 0.2mm solid #c4d4d5; }}
.card h2 {{ margin-bottom: 0.6mm; font-size: 27pt; }} .card h2 small {{ font-size: 15pt; color: #97231b; margin-right: 1mm; }} .means {{ font-size: 15.5pt; line-height: 1.15; color: #97231b; margin-bottom: 3mm; }} .card {{ font-size: 13pt; line-height: 1.38; }}
dl {{ margin: 4.5mm 0; display: grid; grid-template-columns: 1fr 1fr; gap: 5mm; padding: 3.2mm 0; border: solid #93aaab; border-width: 0.25mm 0; }} dt {{ color: #97231b; }} dd {{ margin: 0; line-height: 1.28; }}
.worked li {{ display: grid; grid-template-columns: 27mm 1fr; gap: 5mm; align-items: center; margin-bottom: 3.6mm; }} .worked b {{ display: block; font-size: 15pt; line-height: 1.12; }} .worked p {{ margin: 0.3mm 0 0; line-height: 1.25; }} .worked + .apart {{ margin-top: 5mm; }} .apart {{ margin: 0 0 2mm; }} .apart span {{ color: #97231b; }}
.square {{ display: grid; grid-template-columns: repeat(3, 24mm); gap: 1.5mm; justify-content: center; margin: 2mm 0 4mm; }} .square > div {{ padding: 1.6mm; border-radius: 1.2mm; }} .plan > div {{ height: 19mm; display: grid; place-items: center; font: 13pt/1.1 Fell, serif; }}
.past {{ background: #cfdff0; }} .mind {{ background: #e6d5ea; }} .why {{ background: #f7e2a8; }} .next {{ background: #cfe6c6; }} .you {{ background: #97231b; color: #fff; }}
.key {{ list-style: none; padding: 0; }} .key li {{ display: grid; grid-template-columns: 6mm 1fr; gap: 3.5mm; margin-bottom: 2.4mm; }} .key li::before {{ content: ""; height: 6mm; border-radius: 0.8mm; background: var(--k); margin-top: 0.6mm; }} .key p {{ margin: 0; }}
.whole .square {{ grid-template-columns: repeat(3, 32mm); margin: 2mm 0 3mm; }}
.told li {{ border-left: 2.4mm solid; background: none; padding-left: 4mm; margin-bottom: 2.6mm; }} .told .past {{ border-color: #9dbfe0; }} .told .mind {{ border-color: #c9a5d2; }} .told .why {{ border-color: #ebc04f; }} .told .next {{ border-color: #93c583; }} .told h3 {{ margin: 0; font: 11.2pt/1.3 Sans, sans-serif; color: #97231b; }} .told p {{ margin: 0; }} .told b {{ font-size: 14.5pt; line-height: 1.15; }} .told small {{ font-size: 9.8pt; color: #3d5253; white-space: nowrap; }}
.six {{ display: grid; grid-template-columns: repeat(6, 7.4mm); gap: 1mm; justify-content: center; margin: 3mm 0 4mm; }} .six i {{ aspect-ratio: 720 / 1040; border-radius: 0.6mm; border: 0.25mm solid #93aaab; }}
.handful {{ margin-bottom: 2.6mm; }} .handful h3 {{ margin: 0; }} .handful p {{ margin: 0 0 1.4mm; }} .handful ul {{ display: grid; grid-template-columns: repeat(8, minmax(0, 1fr)); gap: 1.6mm 3.4mm; margin: 0 0.5mm 0 0; }} .handful li {{ margin: 0; }} .handful a {{ text-decoration: none; }} .handful span {{ display: block; text-align: center; font-size: 8.4pt; line-height: 1.3; padding-top: 0.6mm; }} .handful li:nth-child(2) span {{ margin: 0 -1.7mm; }}
table {{ width: 100%; border-collapse: collapse; }} th, td {{ text-align: left; padding: 1.12mm 2mm 1.12mm 0; border-bottom: 0.2mm solid #c4d4d5; }} thead th {{ color: #97231b; font-weight: 400; }} tbody th a {{ text-decoration: none; }}
.mine {{ border-top: 0.4mm solid #97231b; padding-top: 5mm; margin-bottom: 5mm; }} .mine p {{ margin-bottom: 3.6mm; }} .mine u {{ display: inline-block; height: 1em; width: 22mm; border-bottom: 0.25mm solid #17292a; text-decoration: none; }} .mine u.long {{ width: 62mm; }} .mine u.mid {{ width: 36mm; }} .mine u.full {{ width: 100%; }}
</style><body>
<section class="cover"><h1>ESPERON</h1><p>A beginner’s book<br>of the 36 cards</p>
<img src="{picture("03")}" alt="The Ship" style="left:-5mm;top:93mm;transform:rotate(-13deg)"><img src="{picture("14")}" alt="The Fox" style="right:-5mm;top:93mm;transform:rotate(13deg)"><img src="{picture("27")}" alt="The Letter" style="left:38.5mm;top:82mm"></section>
<section><h2>What is in here</h2><ol class="contents">{"".join(f'<li><a href="#{i}"><span>{t}</span><span>{AT[i]}</span></a></li>' for i, t in (("start", "Start here"), ("pairs", "Two cards make a sentence"), ("ask", "What to ask"), ("first", "Your first reading"), ("stuck", "When it makes no sense"), ("three", "Three in a row"), ("nine", "The square of nine"), ("whole", "One reading, start to finish"), ("all", "All 36"), ("hard", "The cards that look bad"), ("handfuls", "Learn them in handfuls")))}<li><a href="#c1"><span>The 36 cards</span><span>{PAGE(1) - 1}</span></a></li>{"".join(f'<li><a href="#{i}"><span>{t}</span><span>{AT[i]}</span></a></li>' for i, t in (("table", "Every pair there is"), ("old", "Where the cards come from"), ("own", "Pages for your own readings")))}</ol>
<p>Each painting faces its words. On a screen, choose two pages side by side, with a cover page. The pages are A5, so two fit on a sheet of A4, and one alone comes out large.</p></section>
<section id="start"><h2>Start here</h2>
<p>There are 36 cards in this pack, with one plain picture on each: a ship, a key, a fox, a letter. There is nothing hidden in the pictures. If you know what a dog is like, you know most of what the Dog means.</p>
<p>One card alone says very little. So you read them in pairs, and the pair makes a short sentence. Then comes the part that is yours, which is to say what the sentence has to do with you.</p>
<p>People call these Lenormand cards. They are not tarot. Tarot has 78 cards with crowded scenes on them, and one card can keep you busy for an hour. These are small and quick, and rather blunt.</p>
<h3>You do not have to believe in it</h3><p>The cards fall by chance. There is no scientific evidence that they tell anybody anything, and nothing in this book predicts anything. What they are good at is putting two things side by side that you had not put together yourself. You do the rest, and it is often interesting.</p>
<h3>What you need</h3><p>A pack of Lenormand cards, from any maker. If you have none, the cards shuffle themselves at <a href="https://esperon.retroverse.studio/">esperon.retroverse.studio</a>, and there is a small pack to print and cut out <a href="https://esperon-2600.retroverse.studio/print.html">with the Atari version</a>.</p>
<p>In a hurry? Go to {see("first", "your first reading")}.</p></section>
<section id="pairs"><h2>Two cards make a sentence</h2>
<p>The first card is the thing. The second card says what sort of thing it is. That is the whole of the grammar.</p>
<ul class="eg"><li>{two(27, 14)}<div><b>{pair(27, 14)}</b><p>The Letter is a letter. The Fox after it makes you look at the small print.</p></div></li>
<li>{two(27, 24)}<div><b>{pair(27, 24)}</b><p>It is the same letter, and now you want to keep it.</p></div></li>
<li>{two(27, 21)}<div><b>{pair(27, 21)}</b><p>The same letter again. It has not got past somebody’s desk.</p></div></li></ul></section>
<section><h2>Turn them round</h2><p>The order matters. Change it, and the sentence changes.</p>
<ul class="eg"><li>{two(14, 27)}<div><b>{pair(14, 27)}</b><p>Now the trick is the thing. Somebody wrote it down, which was careless of them.</p></div></li>
<li>{two(4, 17)}<div><b>{pair(4, 17)}</b><p>The home is the thing, and it is changing.</p></div></li>
<li>{two(17, 4)}<div><b>{pair(17, 4)}</b><p>The change is the thing, and it is happening near you.</p></div></li></ul>
<p>Any card can go with any other, either way round. That makes 1,260 pairs. You do not need to learn them. You need 36 cards and one rule.</p>
<p>The words of every pair are in {see("table", "the table at the back")}.</p></section>
<section id="ask"><h2>What to ask</h2>
<p>You can ask nothing, and see what turns up. But a question gives the cards something to be about.</p>
<p>A question that wants a yes or a no goes badly. The cards have no yes. Ones that begin with <b>what</b> or <b>how</b> go well.</p>
<table><thead><tr><th>Harder to use</th><th>Easier to use</th></tr></thead><tbody><tr><td>Will I get the job?</td><td>What am I not seeing about this job?</td></tr><tr><td>Does she like me?</td><td>What am I like when she is around?</td></tr><tr><td>Should we move?</td><td>What would moving be like for us?</td></tr><tr><td>When will I be rich?</td><td>What do I do with money when I have it?</td></tr></tbody></table>
<h3>Keep it your own</h3><p>Ask about your side of things. Finding out what your sister is up to is a job for your sister, and she has a phone.</p>
<h3>Some things are not for cards</h3><p>If it is about your health, the law or a lot of money, ask somebody who does that for a living. A pack of cards does not know what a lump is.</p>
<h3>Write it down first</h3><p>It is surprising how a question changes, after you have seen the answer.</p></section>
<section id="first"><h2>Your first reading</h2><p>It takes about two minutes.</p>
<ol><li>Think of something small that is on your mind. Leave the big one for another day.</li><li>Shuffle for as long as you like. There is no wrong way to do it.</li><li>Turn over two cards, and put them side by side, the first on the left.</li><li>Look them up. The cards are in order, from page {PAGE(1) - 1}. Most packs have the number on the card. If yours has only the picture, the numbers are in the table on page {AT["table"]}.</li><li>Say the sentence out loud: the first card’s thing, and then the second card’s words. The same table has them all.</li><li>Now say it again as it would be said in your house, about your question.</li></ol>
<div class="eg"><li>{two(12, 25)}<div><b>{pair(12, 25)}</b><p>You asked about a holiday with friends. The talk is going well, and somebody would like to know who is paying for what.</p></div></li></div>
<p>That is a reading. If it made you think of something, it worked. If it did not, shrug and have a cup of tea.</p>
<p>Do one a day for a week, about ordinary days. In the evening, look back and see what the pair could have been. It is the quickest way to learn them, and nobody has to watch.</p></section>
<section id="stuck"><h2>When it makes no sense</h2><p>It often makes no sense at first. Try these, in this order.</p>
<h3>Take it plainly</h3><p>The Letter may be a letter. The Dog may be the dog. People go looking for something deep and walk past the postman.</p>
<h3>Make it smaller</h3><p>“An ending” sounds enormous. It could be the end of the milk.</p>
<h3>Ask who, or where</h3><p>The Bear is somebody. The Tower is somewhere. Put a name to it, and see if the sentence wakes up.</p>
<h3>Say what it is not</h3><p>Try the sentence with a different second card. If the Letter had come with the Heart, you would feel one way. It came with the Mountain. What is the difference?</p>
<h3>Leave it</h3><p>Write the two names down and come back tomorrow. This is a good answer more often than you would think.</p>
<h3>What not to do</h3><p>Do not shuffle again until you get a nicer one. You will get a nicer one, since there are only 36 of them, and you will know that you did it.</p></section>
<section id="three"><h2>Three in a row</h2><p>Lay three cards from left to right. The middle one works twice: it colours the first card, and then it is the thing for the third. So you have two sentences, and one leads to the other.</p>
<div class="row">{pic(18)}{pic(22)}{pic(27)}</div>
<ul class="told"><li class="past"><h3>To begin with</h3><p><b>{pair(18, 22)}</b> <small>The Dog, then the Paths</small></p></li><li class="next"><h3>And then</h3><p><b>{pair(22, 27)}</b> <small>The Paths, then the Letter</small></p></li></ul>
<p>Say that you asked how to be of use to a friend. The first sentence is about them: they are standing at a fork. The second is about the fork. The choice has to be written down somewhere, on a form perhaps, or in a list of what is good and bad about each. You could sit beside them while they do it.</p>
<p>Look at the middle card for longest. It is in both sentences, so it is what the row is mostly about. Here that is the choice, and the friend is only the one who has it.</p>
<p>The last card also gives you something to do, if you want it. For the Letter that is: <b>{esc(C(27)['tries'])}</b> Each card has a line like it at the foot of its page.</p></section>
<section id="nine"><h2>The square of nine</h2><p>Deal nine cards, in three rows of three. The one in the middle is you, or the thing you asked about. The other eight make four pairs around it.</p>{plan()}
<p>Each pair has the same shape. The first card is right beside the middle one. The second is the corner next to that. Follow the colours. You can start with any pair, and the past, on the left, is as good a place as any.</p>
<p>So the card on the left is the thing, and the corner above it says what sort. Then go up, and round.</p>
<p>If you would like to be in it yourself, take out the Gentleman or the Lady first, put that card in the middle, and deal eight around it. Take either one. It only marks your place.</p></section>
<section><h2>What the four pairs are</h2><ul class="key">
<li style="--k:#9dbfe0"><div><h3 style="margin-top:0">The past</h3><p>The card on the left, and the corner above it. What has already been going on. You will know if this one fits, so it is a good place to begin.</p></div></li>
<li style="--k:#c9a5d2"><div><h3 style="margin-top:0">On your mind</h3><p>The card above, and the corner to the right of it. What you are thinking about, which may not be what you asked about.</p></div></li>
<li style="--k:#ebc04f"><div><h3 style="margin-top:0">The reason why</h3><p>The card below, and the corner to the left of it. What is underneath it all. If a reading surprises you, it is usually here.</p></div></li>
<li style="--k:#93c583"><div><h3 style="margin-top:0">What is next</h3><p>The card on the right, and the corner below it. Which way things are leaning. It is not a promise. If you do not care for it, lean the other way.</p></div></li></ul>
<h3>Then join them up</h3><p>Four sentences are not a reading yet. Tell them as a story, in order: this was going on, so I am thinking about this, because of that, and it is heading over there. Use “so” and “because” and “but”. The joining words are where you find out what you think.</p>
<p>This way of pairing the nine is ESPERON’s own. {see("old", "Other people do it differently")}, and they are not wrong.</p></section>
<section id="whole" class="whole"><h2>One reading, start to finish</h2><p>Somebody asks: <b>what shall we do with the spare room?</b> They shuffle, and deal nine. The House falls in the middle, which is almost too good. It does happen, about once in 36 times.</p>{square(NINE)}<p>Before you read the page beside this one, cover it up and have a go.</p></section>
<section><h2>And here is one way to tell it</h2><ul class="told">{lines}</ul>
<p><b>Joined up:</b> we have been hiding boxes in there for years, and now there is a niece who needs a bed. We did promise. So the boxes go, and the room gets to be a room.</p>
<p>The card on the right has something to try, too. For the Garden it is <b>{esc(C(20)['tries'])}</b> So they asked her what colour she would like.</p>
<h3>Somebody else’s nine</h3><p>Suppose that a person with a shop had dealt the same cards. The customers have been dropping off, a few at a time. There is an idea they saw on holiday, and a deal with the bank underneath it all. What is next could be an open day.</p>
<p>Both of them read it properly. The cards did not know about the room or the shop. The people did.</p></section>
<section id="all"><h2>All 36</h2><p>This is the old way. Choose the Gentleman or the Lady to be you, and leave the card in the pack. Shuffle, and lay out everything, in six rows of six. Then find yourself.</p>{six()}
<p>Read the cards that touch yours, in the same four pairs as the square of nine. The others stay on the table and do no harm.</p>
<h3>If you are at the edge</h3><p>Then there is no card on that side, and that part stays empty. On the left edge there is no past in it, and on the right edge there is nothing yet about what is next. It is not a bad sign. You only fell near the end of a row.</p>
<h3>When you know the cards</h3><p>Look at who else is about. See how far the other one, the Lady or the Gentleman, is from you. Find the Heart, or the Fish, or whatever you asked about, and read the card beside it.</p></section>
<section id="hard"><h2>The cards that look bad</h2><p>Some of these pictures are grim. They come from about 1799, when people had a coffin in the parlour now and again and were less shy about it.</p>
<div class="row">{pic(8)}{pic(10)}{pic(36)}{pic(7)}</div>
<p><b>{link(8)}</b> means that something is over. It is not about anybody dying. If you read for somebody else, say that first, before you say anything clever.</p>
<p><b>{link(10)}</b> is a cut. A haircut is a cut.</p>
<p><b>{link(36)}</b> is a load, and people do put loads down.</p>
<p><b>{link(7)}</b> is something you want, or somebody who is hard to read.</p>
<p>Look at which place they are in. The Coffin first is an ending. The Coffin second has finished something else off, and {the(11)} with the Coffin after it is an argument that is over. You would have paid money for that card.</p>
<h3>Reading for other people</h3><p>Ask them what they see before you tell them what it means. Do not give anybody a fright. Do not tell them what to do, and do not tell them about somebody who is not there. If they are really worried about something, put the cards away and make them something to eat.</p></section>
<section id="handfuls"><h2>Learn them in handfuls</h2><p>Thirty-six is a lot to take in at once. Here they are in seven handfuls. Learn one a day, and you have a week’s work.</p>{"".join(handful(i) for i in range(4))}</section>
<section><h2>And three more</h2>{"".join(handful(i) for i in range(4, 7))}
<h3>A game to learn them by</h3><p>Two of you, one pack. Turn over two cards. The first person to make a true sentence of them, about something that has happened in this room, keeps the pair. The other one is the judge of what is true. When the pack is used up, count.</p>
<p>Another, for one person: turn over two cards at breakfast and think of the most boring thing they could mean. Then look out for it all day. {pair(27, 19)} That one is from the council.</p></section>
{"".join(card(n) for n in range(1, 37))}
<section id="table"><h2>Every pair there is</h2><p>Read the first card’s words under First, and then the other card’s under Second.</p>{table(range(1, 19))}</section>
<section><h2>And the other half</h2><p>The Letter and then the Fox: <b>{pair(27, 14)}</b> The Fox is on the page before.</p>{table(range(19, 37))}</section>
<section id="old"><h2>Where the cards come from</h2>
<p>They were a board game. About 1799 a firm in Nuremberg sold <i lang="de">Das Spiel der Hoffnung</i>, the Game of Hope, which Johann Kaspar Hechtel had made. He owned a brass factory, and wrote parlour games as well. You laid the 36 cards in a square and raced along them with two dice. The Anchor won, and the Cross was one step too far. That is why the cards have numbers.</p>
<div class="row">{pic(1)}{pic(35)}{pic(36)}</div>
<p>The leaflet in the box had one more idea. Shuffle the cards, lay them all out, find the gentleman or the lady, and make up a merry story from the ones around them. It gave no meanings.</p>
<p>Marie Anne Lenormand (1772 to 1843) was the famous fortune teller in Paris in Napoleon’s time. After she died, publishers put her name on this pack, and by the 1840s it came with a sheet that said what each card meant. We found nothing that shows she ever used it.</p>
<p>So the fortune telling is younger than the pictures, and the name on it belongs to somebody who may never have seen them. People all over the world still read the cards, and they have been adding to the meanings ever since.</p></section>
<section><h2>How other people read them</h2>
<p>Nearly everybody agrees on one thing: read the cards together, and let one describe another. After that they differ, and you will meet other ways in other books.</p>
<p>Many readers lay out all 36 in four rows of eight and one of four, as the old leaflet did, and read the whole table. Some read lines of five. Some look at how far a card lies from your own, so that a cloud nearby is worse than a cloud across the room.</p>
<p>The meanings are not all agreed either. The Bear is a boss to one reader and money to another. The Tree is often read as health. In many books the Dog, the Fox or the Anchor has the job of being your job. When two books disagree, choose the one that makes better sentences, and stay with it for a while.</p>
<p>The meanings here are the usual ones, and the words are ESPERON’s own. So are the four pairs in the square of nine. They came from the Atari 2600, where there was room for four short sentences and a television line is short.</p>
<h3>And the game?</h3><p>You can still play it. The rules are in <a href="https://esperon-2600.retroverse.studio/print/esperon-booklet.pdf">the booklet of the Atari version</a>, which plays it with you as well.</p></section>
<section id="own"><h2>Your own readings</h2>{form(["The pair:"])}{form(["To begin with:", "And then:"])}<p>There is no need to be neat. The point is to look at it again in a month.</p></section>
<section><h2>A square of nine</h2>{form(["The past:", "On my mind:", "The reason why:", "What is next:"])}<div class="mine"><p>A month later</p><p><u class="full"></u></p><p><u class="full"></u></p><p><u class="full"></u></p></div></section>
<section><h2>About this book</h2>
<p>ESPERON is made by RetroVerse Studios with the help of generative AI models, under the direction of Michael Borck. The models wrote the words and the program that lays out these pages, and painted the cards. They look like old hand-coloured prints, and nothing was engraved. Michael asked for the painted pack and for a beginner’s book, and chose the look from three. The full account is at <a href="https://github.com/retroverse-studios/esperon/blob/main/AI-USE.md">github.com/retroverse-studios/esperon</a>.</p>
<p>Mistakes may remain. If you find one, please <a href="https://github.com/retroverse-studios/esperon/issues">open an issue or send a pull request</a>.</p>
<p>The painted cards shuffle themselves at <a href="https://esperon.retroverse.studio/">esperon.retroverse.studio</a>, where you can also save a reading in your own browser. No account is needed, and nothing you ask is sent anywhere. There is a small ESPERON for the Atari 2600 at <a href="https://esperon-2600.retroverse.studio/">esperon-2600.retroverse.studio</a>, and both belong to <a href="https://fortune.retroverse.studio/">the Fortune Machines</a>.</p>
<p>Where we read about the cards is listed <a href="https://github.com/retroverse-studios/esperon-2600/blob/main/BRIEF.md#where-the-facts-came-from">with the Atari version</a>.</p>
<p>This book is under <a href="https://creativecommons.org/licenses/by-nc-sa/4.0/">CC BY-NC-SA 4.0</a>. You may print it, share it and change it, if you say where it came from, share it the same way and do not sell it.</p>
<p>It is all for fun.</p></section>
</body></html>""".replace("</style>", ".row { display: grid; grid-auto-flow: column; grid-auto-columns: 25mm; gap: 2.5mm; justify-content: center; margin: 3mm 0 4mm; }\n</style>", 1)


def plain(t):
    return re.sub(r"\s+", "", html.unescape(re.sub("<[^>]+>", "", t)))


def pdf(text, out):
    with tempfile.TemporaryDirectory() as tmp:
        src, new = os.path.join(tmp, "b.html"), os.path.join(tmp, "b.pdf")
        open(src, "w", encoding="utf8").write(text)
        subprocess.run([CHROME, "--headless=new", "--disable-gpu", f"--user-data-dir={tmp}/p", "--no-pdf-header-footer", "--generate-pdf-document-outline", f"--print-to-pdf={new}", "file://" + src], check=True, capture_output=True, timeout=110)
        raw = subprocess.run(["pdftotext", new, "-"], capture_output=True, text=True, check=True).stdout.split("\f")[:-1]
        said = [plain(p) for p in raw]
        if len(said) != PAGES:
            open("/tmp/esperon-book.pdf", "wb").write(open(new, "rb").read()) if "--keep" in sys.argv else None
            sys.exit(f"{len(said)} pages, not {PAGES}: something does not fit. They begin:\n" + "\n".join(f"{i + 1}: {' '.join(p.split()[:6])}" for i, p in enumerate(raw)))
        for i, n in AT.items():
            head = plain(re.search(rf'<section id="{i}"[^>]*><h2>(.*?)</h2>', text).group(1))
            if not said[n - 1].startswith(head):
                sys.exit(f"{i} is not on page {n}")
        for c in CARDS:
            on = said[PAGE(c["number"]) - 1]
            for t in [c["name"], c["means"], c["more"], c["first"], c["second"], c["apart"], c["tries"], *(p["says"] for p in c["pairs"])]:
                if any(plain(esc(s)) not in on for s in re.split(r"(?<=[.!?]) ", t)):
                    sys.exit(f"Not on the page of {c['name']}: {t}")
        # Chrome shrinks the whole book if anything sticks out at the side, and then a painting no longer reaches the edge
        subprocess.run(["pdftoppm", "-r", "100", "-f", str(PAGE(6) - 1), "-l", str(PAGE(6) - 1), "-png", "-singlefile", new, tmp + "/edge"], check=True)
        edge = Image.open(tmp + "/edge.png").convert("RGB")
        if min(edge.getpixel((edge.width - 4, edge.height // 2))[2], edge.getpixel((edge.width // 2, edge.height - 4))[2]) > 245:
            sys.exit("The paintings do not reach the edge of the page: something sticks out")
        book = PdfWriter(clone_from=PdfReader(new))
        book.page_layout = "/TwoPageRight"          # opens as a book: the cover, and then two pages at a time
        book.write(out)
    print(f"{os.path.relpath(out, ROOT)}: {PAGES} pages, {os.path.getsize(out) / 1e6:.1f} MB")


def open_book(n=14):
    """The picture of the open book, for the front page."""
    with tempfile.TemporaryDirectory() as tmp:
        subprocess.run(["pdftoppm", "-r", "130", "-f", str(PAGE(n) - 1), "-l", str(PAGE(n)), "-png", OUT, tmp + "/p"], check=True)
        a, b = [Image.open(os.path.join(tmp, f)).convert("RGB").resize((700, 993), Image.LANCZOS) for f in sorted(os.listdir(tmp)) if f.startswith("p-")]
    m = Image.new("RGB", (1400, 993))
    m.paste(a, (0, 0)), m.paste(b, (700, 0))
    for x in range(-30, 30):                    # the fold
        s = m.crop((700 + x, 0, 701 + x, 993))
        m.paste(s.point(lambda v: int(v * (0.82 + 0.18 * abs(x) / 30))), (700 + x, 0))
    m.save(os.path.join(ROOT, "public", "art", "book.webp"), quality=84)


if __name__ == "__main__":
    pdf(page(), OUT)
    open_book()

"""Brings the words over from the cartridge's own files, in the folder beside this one, and adds the longer ones in words/cards.txt
and what the dice game says in words/game.txt.

    python3 tools/words.py      writes src/core/words.json, tests/cases.json and tests/hope.json
"""
import json, os, random, re, sys

HERE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
CART = os.path.join(os.path.dirname(HERE), "esperon-2600")
sys.path.insert(0, os.path.join(CART, "tools"))
import data, web_data

d = web_data.everything()
book = [[x.strip() for x in r.split("|")] for r in open(os.path.join(CART, "words", "booklet.txt")).read().splitlines() if r and r[0] != "#"]
assert [int(r[0]) for r in book] == list(range(1, 37)) and all(len(r) == 3 for r in book)
cards = [{"number": i + 1, "name": d["names"][i], "means": d["means"][i], "thing": d["things"][i], "colour": d["colours"][i], "tries": d["tries"][i],
          "long": book[i][1], "helps": book[i][2]} for i in range(36)]

def longer():
    """words/cards.txt: what is said about each card in the book and on its own page."""
    parts = re.split(r"^(\d+)\n", open(os.path.join(HERE, "words", "cards.txt"), encoding="utf8").read(), flags=re.M)[1:]
    assert [int(n) for n in parts[::2]] == list(range(1, 37))
    used = set()
    for n, text in zip(parts[::2], parts[1::2]):
        more, first, second, *pairs, apart = text.strip().split("\n")
        assert first[:3] == "1> " and second[:3] == "2> " and apart[:2] == "= " and len(pairs) == 3, n
        out = []
        for p in pairs:
            two, says = p.split(" | ")
            a, b = map(int, two.split())
            assert int(n) in (a, b) and a != b and (a, b) not in used, (n, p)
            used.add((a, b))
            out.append({"cards": [a, b], "says": says})
        yield {"more": more, "first": first[3:], "second": second[3:], "pairs": out, "apart": apart[2:]}


for c, more in zip(cards, longer()):
    c.update(more)

def game():
    """What each card says in the Game of Hope, and what it does: marks to pay or take, and where it sends you."""
    says = [[x.strip() for x in r.split("|")] for r in open(os.path.join(HERE, "words", "game.txt"), encoding="utf8").read().splitlines() if r and r[0] != "#"]
    codes = {data.WAIT: "wait", data.HEART: "heart", data.WIN: "win", 0: None}
    for (n, _, _, pay, go), (m, line) in zip(data.cards(), says, strict=True):
        assert n == int(m), m
        go = codes.get(go, go)
        for v in (abs(pay), go if isinstance(go, int) else 0):
            assert not v or re.search(rf"\b{v}\b", line), (n, line)
        yield {"says": line, "pay": pay, "go": go}


def played(games):
    """Whole games for two, by the rules that test the cartridge: the throws, what was chosen, and how things stood after each."""
    sys.path.insert(0, os.path.join(CART, "tests"))
    from test_game import Rules
    rng, out = random.Random(1799), []
    for _ in range(games):
        r, p, turns, won = Rules(), 0, [], False
        while not won:
            d, heart, free = (rng.randint(1, 6), rng.randint(1, 6)), rng.choice((28, 29)), False
            best = r.best(p, *d)
            steps = rng.choice((d[0], d[1], sum(d), best))
            if not r.held(p, *d):
                free, won = True, r.move(p, steps, heart) == "won"
            turns.append([*d, steps if free else 0, heart, best, *r.pos, *r.purse, r.pot, *r.stuck])
            p = 1 - p
        out.append(turns)
    return out


for c, more in zip(cards, game()):
    c["game"] = more
json.dump({"cards": cards, "places": d["places"]}, open(os.path.join(HERE, "src/core/words.json"), "w"), ensure_ascii=False, indent=1)
json.dump(web_data.cases(600), open(os.path.join(HERE, "tests/cases.json"), "w"))
json.dump(played(60), open(os.path.join(HERE, "tests/hope.json"), "w"))
print(len(cards), "cards")

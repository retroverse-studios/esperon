"""Brings the words over from the cartridge's own files, in the folder beside this one.

    python3 tools/words.py      writes src/core/words.json and tests/cases.json
"""
import json, os, sys

HERE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
CART = os.path.join(os.path.dirname(HERE), "esperon-2600")
sys.path.insert(0, os.path.join(CART, "tools"))
import web_data

d = web_data.everything()
book = [[x.strip() for x in r.split("|")] for r in open(os.path.join(CART, "words", "booklet.txt")).read().splitlines() if r and r[0] != "#"]
assert [int(r[0]) for r in book] == list(range(1, 37)) and all(len(r) == 3 for r in book)
cards = [{"number": i + 1, "name": d["names"][i], "means": d["means"][i], "thing": d["things"][i], "colour": d["colours"][i], "tries": d["tries"][i],
          "long": book[i][1], "helps": book[i][2]} for i in range(36)]
json.dump({"cards": cards, "places": d["places"]}, open(os.path.join(HERE, "src/core/words.json"), "w"), ensure_ascii=False, indent=1)
json.dump(web_data.cases(600), open(os.path.join(HERE, "tests/cases.json"), "w"))
print(len(cards), "cards")

# ESPERON

Thirty-six cards with one plain picture each, to read in pairs, in a browser. It grew out of [ESPERON for the Atari 2600](https://esperon-2600.retroverse.studio/), and it is a sibling of [NUMERON](https://numeron.retroverse.studio/), [ASTRON](https://astron.retroverse.studio/), [ARCANON](https://arcanon.retroverse.studio/) and [HEXON](https://hexon.retroverse.studio/).

**Status, 2026-12-28:** the table works. Take two cards, three or nine from a pack that is face down, or lay out all 36 and read the ones around your own. Every card has a page. You can type in the cards from a real pack, save a reading in your browser with a note, print it, or share a link. There is a [beginner's book](https://esperon.retroverse.studio/esperon-book.pdf) to download, 96 pages of A5. The dice game and a pack to print are still to come, and the [brief](BRIEF.md) has the order.

**[Use it at esperon.retroverse.studio](https://esperon.retroverse.studio/)**

![All 36 cards, in the look of old hand-coloured prints](art/pack.jpg)

The meanings belong to a tradition that grew up in the 1800s, and there is no scientific evidence that cards tell anybody anything. It is for fun, and nothing here predicts anything.

## Your readings stay with you

There is no account, and no server gets your data. A saved reading is in your own browser. A link has the cards in it, after the `#`, which a browser does not send to a server. Your question and your note are never in a link.

## To run it here

```
pnpm install
pnpm dev
pnpm test
```

The words about the cards are in [`words/cards.txt`](words/cards.txt). `python3 tools/words.py` brings them into the page, with the short ones from [the cartridge](https://github.com/retroverse-studios/esperon-2600) in the folder beside this one. `python3 tools/book.py` makes the book. `python3 tools/pack.py` makes the cards again from the paintings, and `python3 tools/share.py` makes the picture that a shared link shows.

## Who made this, and how

Michael Borck makes this with the help of generative AI models. [`AI-USE.md`](AI-USE.md) says what they did, what he did, and how the work is checked.

## Licence

The code is under the MIT licence ([`LICENSE`](LICENSE)). The words and the pictures are under CC BY-NC-SA 4.0 ([`LICENSE-DOCS`](LICENSE-DOCS)).

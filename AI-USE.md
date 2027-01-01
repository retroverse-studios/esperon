# How AI was used

ESPERON is made with the help of generative AI models. This page says what they did, what I did, and how the work is checked. It covers the work up to 2027-01-01: a brief, the painted pack, the rules of a reading, the page, the beginner's book, the dice game, the pack to print, and eleven more voices.

## What generative AI models did

- **The brief.** Wrote [`BRIEF.md`](BRIEF.md), from what I asked for and from the notes kept with the Atari cartridge.
- **The code.** Wrote the shuffle, the layouts, the readings, the dice game, the page you use and the tests.
- **The words.** Wrote what each card means. The short words were written for the cartridge and its booklet, and are used here as they are. The longer ones, in [`words/cards.txt`](words/cards.txt), were written for the book and the cards' own pages. It also wrote eleven more voices for a reading, in [`src/core/voices/`](src/core/voices/), with three short pieces each for every card.
- **The pack.** Wrote what each of the 36 cards shows, in [`tools/paint.py`](tools/paint.py), and an image model painted them. They look like hand-coloured prints, and nothing was engraved. A program trims them, and puts the back together from the Clover and the Anchor.
- **The trial paintings.** Wrote what each card shows, and an image model painted it. The words it was given are in [`art/trials/trial.py`](art/trials/trial.py). One look is like an old print, one like a sailor's tattoo and one like carved wood. Nothing was engraved, inked or carved.
- **The book.** Wrote its other pages, in [`tools/book.py`](tools/book.py), and the program that lays them out.
- **The dice game.** Wrote the game as you play it here, and the line each card says, in [`words/game.txt`](words/game.txt).
- **The pack to print.** Wrote the four extra cards and the program that lays out the sheets, [`tools/sheets.py`](tools/sheets.py).
- **The documents.** Wrote the README, the journal and this page.

## What I did

I asked for a bigger web version of the cartridge, as the other four machines have, with artwork for the cards from an image model and a book to download. I chose the old print from the three looks on trial. I asked for the voices that NUMERON and ASTRON have.

I am not an expert on these cards.

## What AI did not make

The cards are from *Das Spiel der Hoffnung*, a board game that Johann Kaspar Hechtel of Nuremberg published about 1799. The meanings came later, from many people. [The cartridge's brief](https://github.com/retroverse-studios/esperon-2600/blob/main/BRIEF.md) lists where we read about them.

The rules of the dice game are Hechtel's, from [the English translation](https://www.tarotassociation.net/lenormand/GameofHope.pdf) by Steph Myriel Es-Tragon, published by Tarot Professionals. None of its wording is used. Moving by one die, and getting out after two throws, are our changes.

## How the work is checked

A model looked at every painted card, and eight were painted again. A model opened every screen in a browser at computer and phone sizes, and looked at pictures of them. `pnpm test` opens 600 of the cartridge's readings and compares what they say with the cartridge's own Python. It checks that a shuffle puts every card in every place as often as any other, that a reading works wherever your card falls, that links read back the same, and that saved readings survive going to a file and back. It checks that every voice has words of its own for every card, and that the cards and their places stay the same. `node tests/look.mjs OUT` has all twelve tell a pair, the cartridge's nine and the whole pack in Chrome, in a wide window and a phone's. The program that makes the book stops if a page does not fit, if any of a card's words are missing from its page, or if a page number in the text is wrong. A model looked at the pages as pictures.

The tests play 60 whole games of the dice game beside the Python that tests the cartridge, and compare the two after every throw. They play 2,700 more rounds with two, three and four players, and count the marks after each move. A browser played ten rounds to the end, at computer and phone sizes. The program that makes the pack stops if a card's words are missing or too long, or if the code on the last card does not read.

Mistakes may remain. If you find one, please [open an issue](https://github.com/retroverse-studios/esperon/issues) or send a pull request.

## The history

Commits made with a model carry a co-author line.

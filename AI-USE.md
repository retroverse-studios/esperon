# How AI was used

ESPERON is made with the help of generative AI models. This page says what they did, what I did, and how the work is checked. It covers the work up to 2026-12-28: a brief, the painted pack, the rules of a reading, the page, and the beginner's book.

## What generative AI models did

- **The brief.** Wrote [`BRIEF.md`](BRIEF.md), from what I asked for and from the notes kept with the Atari cartridge.
- **The code.** Wrote the shuffle, the layouts, the readings, the page you use and the tests.
- **The words.** Wrote what each card means. The short words were written for the cartridge and its booklet, and are used here as they are. The longer ones, in [`words/cards.txt`](words/cards.txt), were written for the book and the cards' own pages.
- **The pack.** Wrote what each of the 36 cards shows, in [`tools/paint.py`](tools/paint.py), and an image model painted them. They look like hand-coloured prints, and nothing was engraved. A program trims them, and puts the back together from the Clover and the Anchor.
- **The trial paintings.** Wrote what each card shows, and an image model painted it. The words it was given are in [`art/trials/trial.py`](art/trials/trial.py). One look is like an old print, one like a sailor's tattoo and one like carved wood. Nothing was engraved, inked or carved.
- **The book.** Wrote its other pages, in [`tools/book.py`](tools/book.py), and the program that lays them out.
- **The documents.** Wrote the README, the journal and this page.

## What I did

I asked for a bigger web version of the cartridge, as the other four machines have, with artwork for the cards from an image model and a book to download. I chose the old print from the three looks on trial.

I am not an expert on these cards.

## What AI did not make

The cards are from *Das Spiel der Hoffnung*, a board game that Johann Kaspar Hechtel of Nuremberg published about 1799. The meanings came later, from many people. [The cartridge's brief](https://github.com/retroverse-studios/esperon-2600/blob/main/BRIEF.md) lists where we read about them.

## How the work is checked

A model looked at every painted card, and eight were painted again. A model opened every screen in a browser at computer and phone sizes, and looked at pictures of them. `pnpm test` opens 600 of the cartridge's readings and compares what they say with the cartridge's own Python. It checks that a shuffle puts every card in every place as often as any other, that a reading works wherever your card falls, that links read back the same, and that saved readings survive going to a file and back. The program that makes the book stops if a page does not fit, if any of a card's words are missing from its page, or if a page number in the text is wrong. A model looked at the pages as pictures.

Mistakes may remain. If you find one, please [open an issue](https://github.com/retroverse-studios/esperon/issues) or send a pull request.

## The history

Commits made with a model carry a co-author line.

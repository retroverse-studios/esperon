import type { CSSProperties } from 'react';
import { useState } from 'react';
import { inline, LAYOUTS } from '../core/names';
import { card, CARDS, COUNT, pair, type Layout } from '../core/reading';
import { below } from '../core/shuffle';
import type { Saved } from '../core/shelf';
import { ACROSS, large, small } from './Board';

export type Way = Exclude<Layout, 'cart'> | 'own';
const CARTRIDGE = 'https://esperon-2600.retroverse.studio/';
const KINDS = Object.keys(LAYOUTS) as (keyof typeof LAYOUTS)[];

/** The front page: two cards that make a sentence, then the ways to lay them out, and where they come from. */
export function Front({ question, ask, choose, list, shelf }: {
  question: string; ask: (q: string) => void; choose: (w: Way) => void; list: readonly Saved[]; shelf: React.ReactNode;
}) {
  const [two, setTwo] = useState([27, 14]), [turns, turn] = useState([0, 0]);
  // Where the shelf goes is settled when the page opens. If it moved when the last reading was deleted, Undo would go with it.
  const [had] = useState(list.length > 0);
  const change = (i: number) => {
    let c = 1 + below(36);
    while (two.includes(c)) c = 1 + below(36);
    setTwo(two.map((o, k) => (k === i ? c : o)));
    turn(turns.map((t, k) => (k === i ? t + 1 : t)));
  };
  return (
    <div className="front">
      <section className="hero">
        <div className="intro">
          <h1>Two cards make a sentence</h1>
          <p className="lead">There are 36 cards, with one plain picture on each. The first card is the thing. The second one colours it.</p>
        </div>
        <div className="demo">
          <div className="two">
            {two.map((c, i) => (
              <button key={i} aria-label={`${card(c).name}. Change the ${i ? 'second' : 'first'} card`} onClick={() => change(i)}>
                <img key={turns[i]} className={turns[i] ? 'fresh' : ''} src={large(c)} width="720" height="1040" alt="" fetchPriority="high" />
              </button>
            ))}
          </div>
          <p className="words" aria-live="polite">{pair(two[0]!, two[1]!)}</p>
          <p className="small">{card(two[0]!).name}, then {inline(two[1]!)}. Tap a card to change it.</p>
        </div>
        <div className="ask">
          <label className="asked">Your question, if you want to write it down
            <input value={question} maxLength={140} autoComplete="off" onChange={(e) => ask(e.target.value)} />
          </label>
          <p className="small">Your question stays in this browser. The answer is for fun, and predicts nothing.</p>
          <p className="ways"><button className="go" onClick={() => choose('pair')}>Take two cards</button> <button className="plain" onClick={() => document.getElementById('ways')?.scrollIntoView()}>Or lay out more</button></p>
        </div>
      </section>

      {had && shelf}

      <section id="ways">
        <h2>Four ways to lay them</h2>
        <ul className="kinds">
          {KINDS.map((l) => (
            <li key={l}><button onClick={() => choose(l)}>
              <span className="plan" data-layout={l} style={{ '--across': ACROSS[l] } as CSSProperties} aria-hidden="true">{Array.from({ length: COUNT[l] }, (_, i) => <i key={i} />)}</span>
              <b>{LAYOUTS[l].name}</b><span>{LAYOUTS[l].what}</span>
            </button></li>
          ))}
        </ul>
        <p>Have you got a pack of your own? <button className="plain" onClick={() => choose('own')}>Say which cards fell</button>, and read them here.</p>
      </section>

      <section>
        <h2>The whole pack</h2>
        <ul className="strip">
          {CARDS.map((c) => <li key={c.number}><a href={`#card-${c.number}`}><img src={small(c.number)} width="240" height="347" alt={c.name} loading="lazy" /></a></li>)}
        </ul>
        <p>Each card has a page, with what it means and what it does to the card before it. <a href="#cards">Browse all 36</a>.</p>
      </section>

      <section className="volume">
        <a href="./esperon-book.pdf"><img src="./art/book.webp" width="1400" height="993" alt="The book open at the Fox: the painting fills the left page, and what the card means is on the right" loading="lazy" /></a>
        <div>
          <h2>A beginner’s book</h2>
          <p>It starts from nothing: what the cards are, how to read a pair, what to ask, and one reading from start to finish. Then every card has its painting on one page and its words on the other, with three pairs explained.</p>
          <p><a href="./esperon-book.pdf">Get the book</a>, free, as a PDF. It has 96 pages of A5, and is 6 MB.</p>
        </div>
      </section>

      <section className="volume">
        <img src="./art/print.webp" width="1286" height="909" alt="A sheet of the pack: eight cards with their names and numbers, and marks to cut by" loading="lazy" />
        <div>
          <h2>The pack, to print and cut out</h2>
          <p>All 36 cards, with four more that say how to read them and how to play. A small die under a name says what the card does in <a href="#game">the dice game</a>.</p>
          <p>It takes five sheets, printed on both sides at 100%, on card if your printer can take it. A card is a little smaller than A7, so A7 sleeves fit.</p>
          <p>Free, as a PDF of 5 MB: <a href="./print/esperon-pack-a4.pdf">A4</a> or <a href="./print/esperon-pack-letter.pdf">US Letter</a>.</p>
        </div>
      </section>

      <section className="volume hopeful">
        <a href="#game"><img src="./art/game.webp" width="1100" height="1032" alt="The 36 cards laid out as a board, with four round counters on them: a red heart, a blue spade, a green club and a gold diamond" loading="lazy" /></a>
        <div>
          <h2>Play the Game of Hope</h2>
          <p>Race along the 36 cards with two dice, from the Rider to the Anchor. The Fox sends you back, the Coffin holds you up, and the first to the Anchor takes the pot.</p>
          <p>Two to four can play round one screen. ESPERON will take a seat if you are short of people.</p>
          <p><a className="go" href="#game">Play it</a></p>
        </div>
      </section>

      <section className="old">
        <h2>They were a board game first</h2>
        <div>
          <p>About 1799 Johann Kaspar Hechtel of Nuremberg published <i lang="de">Das Spiel der Hoffnung</i>, the Game of Hope. You laid the 36 cards in a square, six by six, and raced along them with two dice. The Anchor won. The Coffin held you up.</p>
          <p>The leaflet in the box had a second use for them. Lay out all the cards, find the one that is you, and make up a funny story from the ones around it. It gave no meanings.</p>
          <p>The meanings came later, in the 1800s, and so did the name most people know them by. Marie Anne Lenormand was a famous fortune teller in Paris. Her name was put on the cards after she died.</p>
        </div>
      </section>

      <section className="atari">
        <div>
          <h2>It began on an Atari 2600</h2>
          <p>There is a small ESPERON on a games console from 1977. It has the same 36 cards, and you can play the board game on it as well. When a reading ends it draws a QR code, and that takes the reading to your phone.</p>
          <p><a href={CARTRIDGE}>Play the Atari version</a></p>
        </div>
        <img src="./art/atari.png" width="640" height="424" alt="The Atari screen: a house with a red roof, a fox, and the words your own house, and not quite honest" loading="lazy" />
      </section>

      <section>
        <h2>What this is</h2>
        <p className="lead"><strong>It is for fun.</strong> There is no scientific evidence that cards can tell you about yourself or your future. Nothing here predicts anything, and none of it is advice.</p>
        <p className="lead">The shuffle is fair, and nobody chooses the cards for you. The meanings are a tradition, and joining them into a story is the good part.</p>
      </section>

      <section>
        <h2>Your question stays with you</h2>
        <p className="lead">There is no account and nothing to pay. You can save a reading in this browser with a note, print it, or copy a link to it. The link has the cards in it, and never your question or your note.</p>
      </section>

      {!had && shelf}
    </div>
  );
}

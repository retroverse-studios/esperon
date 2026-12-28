import { useEffect, useRef, useState } from 'react';
import { inline } from '../core/names';
import { card, CARDS, pair, type Card } from '../core/reading';
import { large, small } from './Board';

/** All 36 to browse, or one of them. */
export function Cards({ place }: { place: 'all' | number }) {
  const last = useRef<number | null>(null), top = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    // Back from a card: to where it is among the rest. Otherwise, to the top.
    const one = place === 'all' && last.current && document.getElementById(`to-${last.current}`);
    if (one) { one.scrollIntoView({ block: 'center', behavior: 'instant' }); one.focus({ preventScroll: true }); } else { scrollTo({ top: 0, behavior: 'instant' }); top.current?.focus({ preventScroll: true }); }
    last.current = place === 'all' ? null : place;
  }, [place]);
  if (place !== 'all') return <One key={place} c={card(place)} head={top} />;
  return (
    <section>
      <h1 ref={top} tabIndex={-1}>The 36 cards</h1>
      <p className="lead">One plain thing on each. The numbers come from the board game the cards were made for, where you raced from 1 to 36. They are all in <a href="./esperon-book.pdf">a book for beginners</a>, too (PDF, 6 MB).</p>
      <ol className="cards">
        {CARDS.map((c) => (
          <li key={c.number}><a id={`to-${c.number}`} href={`#card-${c.number}`}>
            <img src={small(c.number)} width="240" height="347" alt="" loading="lazy" />
            <b>{c.number}. {c.name.slice(4)}</b><span className="small">{c.means}</span>
          </a></li>
        ))}
      </ol>
    </section>
  );
}

/** Two small cards and the sentence they make. */
const Two = ({ a, b }: { a: number; b: number }) => (
  <div className="makes">
    <span className="few"><img src={small(a)} width="240" height="347" alt="" /><img src={small(b)} width="240" height="347" alt="" /></span>
    <span><span className="small">{card(a).name}, then {inline(b)}</span><b>{pair(a, b)}</b></span>
  </div>
);

function One({ c, head }: { c: Card; head: React.RefObject<HTMLHeadingElement | null> }) {
  const [other, setOther] = useState(c.number === 14 ? 27 : 14), o = card(other);
  const before = card(((c.number + 34) % 36) + 1), after = card((c.number % 36) + 1);
  return (
    <article className="one">
      <img className="print" src={large(c.number)} width="720" height="1040" alt={`An old print of ${inline(c.number)}`} />
      <div>
        <p className="small">Card {c.number} of 36</p>
        <h1 ref={head} tabIndex={-1}>{c.name}</h1>
        <p className="words">{c.means}</p>
        <p className="lead">{c.more}</p>
        <dl className="lead">
          <div><dt>When it comes first</dt><dd>{c.first}</dd></div>
          <div><dt>When it comes second</dt><dd>{c.second}</dd></div>
          <div><dt>Easily mixed up</dt><dd>{c.apart}</dd></div>
          <div><dt>In <a href="#game">the dice game</a></dt><dd>{c.game.says}</dd></div>
        </dl>
        <section className="worked">
          <h2>Three pairs, in plain words</h2>
          <ul>{c.pairs.map(({ cards: [a, b], says }) => <li key={says}><Two a={a!} b={b!} /><p>{says}</p></li>)}</ul>
        </section>
        <section className="beside">
          <h2>Put a card beside it</h2>
          <label>The other card <select value={other} onChange={(e) => setOther(+e.target.value)}>{CARDS.filter((x) => x !== c).map((x) => <option key={x.number} value={x.number}>{x.name}</option>)}</select></label>
          <ul>
            {[[c, o], [o, c]].map(([a, b]) => (
              <li key={a!.number}><Two a={a!.number} b={b!.number} /></li>
            ))}
          </ul>
        </section>
        <nav className="turns" aria-label="Cards">
          <a href={`#card-${before.number}`} rel="prev"><span aria-hidden="true">← </span>{before.name}</a>
          <a href="#cards">All 36</a>
          <a href={`#card-${after.number}`} rel="next">{after.name}<span aria-hidden="true"> →</span></a>
        </nav>
      </div>
    </article>
  );
}

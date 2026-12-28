import type { CSSProperties } from 'react';
import { useState } from 'react';
import { LAYOUTS } from '../core/names';
import { CARDS, card, COUNT, GENTLEMAN, LADY, type Layout, type Reading } from '../core/reading';
import { ACROSS, small } from './Board';

type Kind = Exclude<Layout, 'cart'>;
/** Cards from a real pack: tap them in the order they lie. */
export function Own({ onRead }: { onRead: (r: Reading) => void }) {
  const [layout, setLayout] = useState<Kind>('pair'), [me, setMe] = useState(LADY), [cards, set] = useState<number[]>([]);
  const n = COUNT[layout], full = cards.length === n;
  return (
    <div className="own">
      <p className="lead">Shuffle a pack of your own and lay the cards out. Then tap them here in the order they lie, from the left, with the top row first.</p>
      <div className="pickers">
        <label>How you laid them <select value={layout} onChange={(e) => { const to = e.target.value as Kind; setLayout(to); set(cards.slice(0, COUNT[to])); }}>
          {(Object.keys(LAYOUTS) as Kind[]).map((l) => <option key={l} value={l}>{LAYOUTS[l].name}{l === 'all' ? ', in rows of six' : ''}</option>)}
        </select></label>
        {layout === 'all' && <label>Your card <select value={me} onChange={(e) => setMe(+e.target.value)}>{[GENTLEMAN, LADY].map((c) => <option key={c} value={c}>{card(c).name}</option>)}</select></label>}
      </div>
      <div className="mine">
        <ol className="board places" data-layout={layout} style={{ '--across': ACROSS[layout] } as CSSProperties}>
          {Array.from({ length: n }, (_, i) => <li key={i}>{cards[i] ? <img src={small(cards[i])} width="240" height="347" alt={card(cards[i]).name} /> : <span className={'empty' + (i === cards.length ? ' next' : '')} />}</li>)}
        </ol>
        <div>
          <p role="status">{full ? 'That is all of them.' : `${cards.length} of ${n} cards`}</p>
          <p className="ways">
            <button className="go" disabled={!full} onClick={() => onRead(layout === 'all' ? { layout, cards, me } : { layout, cards })}>Read them</button>
            <button className="plain" disabled={!cards.length} onClick={() => set(cards.slice(0, -1))}>Take the last one back</button>
          </p>
          <ul className="all36">
            {CARDS.map((c) => <li key={c.number}><button disabled={full || cards.includes(c.number)} onClick={() => set([...cards, c.number])}><img src={small(c.number)} width="240" height="347" alt="" loading="lazy" /><span>{c.name.slice(4)}</span></button></li>)}
          </ul>
        </div>
      </div>
    </div>
  );
}

import type { CSSProperties } from 'react';
import { useState } from 'react';
import { card, COUNT, tell, thing, type Layout } from '../core/reading';
import { shuffle } from '../core/shuffle';
import type { Voice } from '../core/voices';
import { ACROSS, BACK, large } from './Board';
import { Fan } from './Fan';

/** Take cards from the pack one at a time. Each is turned over as it lands. */
export function Lay({ layout, voice, onRead }: { layout: Exclude<Layout, 'all' | 'cart'>; voice: Voice; onRead: (cards: number[]) => void }) {
  const [pack] = useState(() => shuffle()), [taken, take] = useState<number[]>([]);
  const cards = taken.map((at) => pack[at]!), n = COUNT[layout], left = n - cards.length;
  const pick = (at: number) => { if (left > 0 && !taken.includes(at)) take([...taken, at]); };
  const rest = () => take([...taken, ...pack.map((_, i) => i).filter((i) => !taken.includes(i)).slice(0, left)]);
  const last = cards.at(-1);
  let said = layout === 'nine' ? 'Take nine cards from the pack. They fill the square a row at a time.' : `Take ${n === 2 ? 'two' : 'three'} cards from the pack.`;
  if (last && left) said = layout === 'nine' ? `${card(last).name}. ${left} to go.` : `${card(last).name}. “${thing(last, voice).replace(/,$/, '')}…”`;
  if (!left) said = layout === 'pair' ? tell({ layout, cards }, voice).parts[0]!.says : 'That is all of them.';
  return (
    <div className="lay">
      <ol className="board places" data-layout={layout} style={{ '--across': ACROSS[layout] } as CSSProperties}>
        {Array.from({ length: n }, (_, i) => (
          <li key={i}>{cards[i] ? (
            <span className="over"><img src={large(cards[i])} width="720" height="1040" alt={card(cards[i]).name} /><img src={BACK} width="720" height="1040" alt="" /></span>
          ) : <span className={'empty' + (i === cards.length ? ' next' : '')} />}</li>
        ))}
      </ol>
      <div className="taking">
        <p className="said" role="status">{said}</p>
        {left ? <>
          <Fan gone={taken} onPick={pick} />
          <p><button className="plain" onClick={rest}>{cards.length ? 'Deal me the rest' : 'Deal them for me'}</button></p>
        </> : <p className="done"><button className="go" autoFocus onClick={() => onRead(cards)}>Read {layout === 'pair' ? 'more about it' : 'them'}</button></p>}
      </div>
    </div>
  );
}

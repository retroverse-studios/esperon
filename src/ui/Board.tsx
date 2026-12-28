import type { CSSProperties } from 'react';
import { card, type Layout } from '../core/reading';

const two = (n: number) => String(n).padStart(2, '0');
export const large = (n: number) => `./cards/${two(n)}.webp`;
export const small = (n: number) => `./cards/small/${two(n)}.webp`;
export const BACK = './cards/back.webp';
export const ACROSS: Record<Layout, number> = { pair: 2, three: 3, nine: 3, all: 6, cart: 3 };

/** The cards as they lie. lit: the places that the part being read is about. */
export function Board({ layout, cards, lit, me, chosen, onCard, dealt }: {
  layout: Layout; cards: readonly number[]; lit?: readonly number[]; me?: number | null; chosen?: number | null; onCard: (at: number) => void; dealt?: boolean;
}) {
  const picture = layout === 'pair' || layout === 'three' ? large : small;
  return (
    <ol className={'board' + (lit?.length ? ' some' : '') + (dealt ? ' dealt' : '')} data-layout={layout} style={{ '--across': ACROSS[layout] } as CSSProperties}>
      {cards.map((c, i) => (
        <li key={c} style={{ '--i': i } as CSSProperties} className={(lit?.includes(i) ? 'lit ' : '') + (me === i ? 'me' : '')}>
          <button type="button" aria-pressed={chosen === i} aria-label={card(c).name + (me === i ? ', the card in the middle of the reading' : '')} onClick={() => onCard(i)}>
            <img src={picture(c)} width="720" height="1040" alt="" draggable={false} />
          </button>
        </li>
      ))}
    </ol>
  );
}

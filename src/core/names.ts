import { card, CARDS, unlink, type Layout, type Reading } from './reading';

/** "The Fox" in the middle of a sentence. */
export const inline = (n: number) => card(n).name.replace(/^The/, 'the');
const listed = (cards: readonly number[]) => cards.map((c, i) => (i ? inline(c) : card(c).name)).join(', ').replace(/, ([^,]*)$/, ' and $1');

/** What a reading is called. */
export function title({ layout, cards, me }: Reading): string {
  if (layout === 'pair' || layout === 'three') return listed(cards);
  if (layout === 'nine') return `Nine cards, round ${inline(cards[4]!)}`;
  return `${layout === 'all' ? 'All 36' : 'Nine cards'}, round ${inline(me!)}`;
}
export const LAYOUTS: Record<Exclude<Layout, 'cart'>, { name: string; what: string }> = {
  pair: { name: 'Two cards', what: 'One sentence. The quickest way to ask.' },
  three: { name: 'Three in a row', what: 'Two sentences, one after the other.' },
  nine: { name: 'A square of nine', what: 'What is behind you, on your mind, underneath it all, and next.' },
  all: { name: 'All 36', what: 'The old way. Find your own card and read the ones around it.' },
};

/** Two codes can hold the same reading, because each link is scrambled afresh. */
export const same = (a: string, b: string) => { const x = unlink(a); return x !== null && JSON.stringify(x) === JSON.stringify(unlink(b)); };

/** Where a link goes: all the cards, one of them, the dice game, or null when it is something else. */
export type Place = 'all' | 'game' | number;
export function placeOf(hash: string): Place | null {
  if (hash === '#game') return 'game';
  if (hash === '#cards') return 'all';
  const n = Number(/^#card-([1-9]\d?)$/.exec(hash)?.[1]);
  return n >= 1 && n <= CARDS.length ? n : null;
}

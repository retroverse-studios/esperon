import words from './words.json';
import { dice, below, type Roll } from './shuffle';
import { words as own, type Voice } from './voices';

export type Card = (typeof words.cards)[number];
export const CARDS: readonly Card[] = words.cards;
export const card = (n: number): Card => {
  const c = CARDS[n - 1];
  if (!c) throw new RangeError(`there is no card ${n}`);
  return c;
};

/**
 * pair: two cards. three: a row. nine: a square, read around the card in the middle.
 * all: the whole pack, six rows of six, read around your own card, wherever it falls.
 * cart: nine cards from the Atari cartridge, with your own in the middle.
 */
export type Layout = 'pair' | 'three' | 'nine' | 'all' | 'cart';
export const COUNT: Record<Layout, number> = { pair: 2, three: 3, nine: 9, all: 36, cart: 9 };
export const GENTLEMAN = 28, LADY = 29;
/** cards: as they lie, row by row. me: your own card, in the layouts that have one. */
export type Reading = { layout: Layout; cards: readonly number[]; me?: number };

/** Two cards make a sentence: the first is the thing, and the second gives it its colouring. */
export const pair = (a: number, b: number, v: Voice = 'house') => `${thing(a, v)} ${own(v, b)?.[1] ?? card(b).colour}`;
export const thing = (n: number, v: Voice) => own(v, n)?.[0] ?? card(n).thing;
const advice = (n: number, v: Voice) => own(v, n)?.[2] ?? card(n).tries;

/** One pair of the reading. at: where its two cards are in `cards`. */
export type Part = { name: string; lies: string; at: readonly number[]; says: string };
export type Told = { parts: Part[]; tries: string; around: number | null };

/** The four pairs round a card, as the cartridge reads them: each neighbour with the corner next to it. Rows down, columns across. */
const ROUND = [[[0, -1], [-1, -1]], [[-1, 0], [-1, 1]], [[1, 0], [1, -1]], [[0, 1], [1, 1]]] as const;
const EMPTY = [
  'There is nothing behind you. Your card lies at the edge, so the past is not in this one.',
  'There is nothing above you. Your card lies at the edge, so your mind is your own business.',
  'There is nothing below you. Your card lies at the edge, so the reason why is not here.',
  'There is nothing ahead of you. Your card lies at the edge, so what is next is still blank.',
];

function around(cards: readonly number[], wide: number, middle: number, v: Voice): Part[] {
  const tall = cards.length / wide, row = Math.floor(middle / wide), column = middle % wide;
  return ROUND.map((two, i) => {
    const at = two.map(([r, c]) => [row + r, column + c] as const).filter(([r, c]) => r >= 0 && r < tall && c >= 0 && c < wide).map(([r, c]) => r * wide + c);
    const [a, b] = at, place = words.places[i]!;
    // beside an edge the corner can be missing and the neighbour there. Never the other way about
    const says = a === undefined ? EMPTY[i]! : b === undefined ? `${thing(cards[a]!, v).replace(/,$/, '')}.` : pair(cards[a]!, cards[b]!, v);
    return { ...place, at, says };
  });
}

export function tell({ layout, cards, me }: Reading, v: Voice = 'house'): Told {
  if (cards.length !== COUNT[layout] || new Set(cards).size !== cards.length) throw new RangeError('those cards do not make this layout');
  if (layout === 'pair') return { parts: [{ name: 'The pair', lies: 'The first card is the thing, and the second colours it', at: [0, 1], says: pair(cards[0]!, cards[1]!, v) }], tries: advice(cards[1]!, v), around: null };
  if (layout === 'three') {
    return {
      parts: [{ name: 'To begin with', lies: 'The first card, coloured by the second', at: [0, 1], says: pair(cards[0]!, cards[1]!, v) },
        { name: 'And then', lies: 'The second card, coloured by the third', at: [1, 2], says: pair(cards[1]!, cards[2]!, v) }],
      tries: advice(cards[2]!, v), around: null,
    };
  }
  const middle = layout === 'all' ? cards.indexOf(me!) : 4;
  if (middle < 0) throw new RangeError('your own card is not there');
  const parts = around(cards, layout === 'all' ? 6 : 3, middle, v), ahead = parts[3]!.at[0];
  // the cartridge takes its advice from the card ahead. At the edge there is none, so your own card gives it
  return { parts, tries: advice(cards[ahead ?? middle]!, v), around: middle };
}

/* Links. The cartridge's are 20 digits: esperon-2600/site/report/reading.js has the same. The table's own begin with a
   letter for the layout, and then the cards in base 36. Both scramble the cards, so that a link cannot be read at a
   glance. It is not a lock: whoever has the link can open it. */
const wrap = (v: number, n: number) => ((v % n) + n) % n;
function scramble(values: readonly number[], n: number, roll: Roll): number[] {
  const out = [below(n, roll), below(n, roll), below(n, roll)];
  for (const v of values) out.push(wrap(v + out.at(-1)! + out.at(-3)!, n));
  return out;
}
const plain = (c: readonly number[], n: number) => c.slice(3).map((v, i) => wrap(v - c[i + 2]! - c[i]!, n));

const LETTERS: Record<Exclude<Layout, 'cart'>, string> = { pair: 'p', three: 't', nine: 'n', all: 'a' };
/** The cartridge names the eight round you in pairs, and here they lie row by row. */
const AS_READ = [3, 0, 1, 2, 7, 6, 5, 8];

export function link({ layout, cards, me }: Reading, roll: Roll = dice): string {
  if (layout === 'cart') return scramble([cards[4]! - 27, ...AS_READ.flatMap((i) => [Math.floor(cards[i]! / 10), cards[i]! % 10])], 10, roll).join('');
  const values = cards.map((c) => c - 1);
  if (layout === 'all') values.unshift(me! - 1);
  return LETTERS[layout] + scramble(values, 36, roll).map((v) => v.toString(36)).join('');
}

export function unlink(text: string): Reading | null {
  const t = text.replace(/^#/, '');
  let r: Reading;
  if (/^\d{20}$/.test(t)) {
    const p = plain([...t].map(Number), 10), cards = new Array<number>(9);
    cards[4] = p[0]! + 27;
    AS_READ.forEach((place, i) => { cards[place] = p[1 + 2 * i]! * 10 + p[2 + 2 * i]!; });
    r = { layout: 'cart', cards, me: cards[4] };
  } else {
    const layout = (Object.keys(LETTERS) as Exclude<Layout, 'cart'>[]).find((l) => LETTERS[l] === t[0]);
    if (!layout || !/^[0-9a-z]+$/.test(t)) return null;
    const p = plain([...t.slice(1)].map((c) => parseInt(c, 36)), 36).map((v) => v + 1);
    r = layout === 'all' ? { layout, me: p[0]!, cards: p.slice(1) } : { layout, cards: p };
  }
  const good = r.cards.length === COUNT[r.layout] && new Set(r.cards).size === r.cards.length && r.cards.every((c) => c >= 1 && c <= 36)
    && (r.layout === 'cart' || r.layout === 'all' ? r.me === GENTLEMAN || r.me === LADY : true);
  return good ? r : null;
}

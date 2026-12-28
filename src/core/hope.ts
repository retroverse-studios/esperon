import { card, GENTLEMAN, LADY } from './reading';

/** The Game of Hope: a race along the cards, from the Rider to the Anchor. The rules are the cartridge's, for up to four. */
export const START = 16, STAKE = 6, ANCHOR = 35, LAST = 36;
export type Seat = { name: string; robot: boolean; colour: number; at: number; purse: number; stuck: number; said: string };
export type Hope = { seats: readonly Seat[]; pot: number; turn: number; won: boolean };
export type Player = Pick<Seat, 'name' | 'robot' | 'colour'>;
/** What came of a move. to: the card landed on. at: where the counter ends up. back: it went past the end and was counted back. */
export type Landed = { to: number; at: number; back: boolean; paid: number; won: boolean };

/** Everybody puts in the stake, or what they have. */
export function open(players: readonly Player[], purses: readonly number[] = players.map(() => START), first = 0): Hope {
  const stakes = purses.map((p) => Math.min(STAKE, p));
  return {
    seats: players.map(({ name, robot, colour }, i) => ({ name, robot, colour, at: 1, purse: purses[i]! - stakes[i]!, stuck: 0, said: '' })),
    pot: stakes.reduce((a, b) => a + b, 0), turn: first, won: false,
  };
}
/** Another round with the marks as they are, unless somebody has none. The next player after the winner begins. */
export function again(g: Hope): Hope {
  const purses = g.seats.map((s) => s.purse), broke = purses.includes(0);
  return open(g.seats, broke ? undefined : purses, (g.turn + 1) % g.seats.length);
}

/** Where a move ends. Past the last card you are counted back. */
export function ends(at: number, steps: number): { to: number; back: boolean } {
  const to = at + steps, back = to > LAST;
  return { to: back ? 2 * LAST - to : to, back };
}
/** The cards a counter touches on the way. */
export const path = (at: number, steps: number) => Array.from({ length: steps }, (_, i) => ends(at, i + 1).to);
/** Left die, both, right die. The two dice of a double are the same move. */
export const choices = (a: number, b: number) => (a === b ? [a, a + b] : [a, a + b, b]);

const change = (g: Hope, more: Partial<Seat>): Hope => ({ ...g, seats: g.seats.map((s, i) => (i === g.turn ? { ...s, ...more } : s)) });
export const say = (g: Hope, said: string) => change(g, { said });
export const next = (g: Hope): Hope => ({ ...g, turn: (g.turn + 1) % g.seats.length });

/** The throw of somebody who may be held. A double frees them at once, and a second miss frees them for their next turn. */
export function held(g: Hope, a: number, b: number): { game: Hope; held: boolean } {
  const { stuck } = g.seats[g.turn]!;
  return stuck && a !== b ? { game: change(g, { stuck: stuck - 1 }), held: true } : { game: change(g, { stuck: 0 }), held: false };
}

/** Moves whoever's turn it is, and does what the card says. heart: which of the two they chose, if they land on the Heart. */
export function move(g: Hope, steps: number, heart: number = GENTLEMAN): { game: Hope; landed: Landed } {
  if (heart !== GENTLEMAN && heart !== LADY) throw new RangeError('the Heart leads to the Gentleman or the Lady');
  const me = g.seats[g.turn]!, { to, back } = ends(me.at, steps), { pay, go } = card(to).game;
  const won = go === 'win' && !back;
  // Nobody pays more than they have, and the pot gives no more than is in it.
  const paid = won ? g.pot : pay < 0 ? -Math.min(-pay, me.purse) : Math.min(pay, g.pot);
  const at = go === 'heart' ? heart : typeof go === 'number' ? go : to;
  const seats = g.seats.map((s, i) => (i === g.turn ? { ...s, at, purse: s.purse + paid, stuck: go === 'wait' ? 2 : 0 } : s.at === to ? { ...s, stuck: 0 } : s));
  return { game: { ...g, seats, pot: g.pot - paid, won }, landed: { to, at, back, paid, won } };
}

/** The move ESPERON takes: the one that leaves it furthest on. Waiting is as bad as eight cards back. */
export function best(at: number, a: number, b: number): number {
  const worth = (steps: number) => {
    const { to, back } = ends(at, steps), { go } = card(to).game;
    return go === 'win' && !back ? 255 : go === 'wait' ? to - 8 : typeof go === 'number' ? go : to;
  };
  return choices(a, b).reduce((m, s) => (worth(s) > worth(m) ? s : m));
}

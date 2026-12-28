import { describe, expect, it } from 'vitest';
import games from './hope.json';
import { again, best, choices, ends, held, move, next, open, path, type Hope, type Player } from '../src/core/hope';
import { CARDS } from '../src/core/reading';
import { below } from '../src/core/shuffle';

const people = (n: number): Player[] => Array.from({ length: n }, (_, i) => ({ name: `P${i}`, robot: false, colour: i }));
const marks = (g: Hope) => g.pot + g.seats.reduce((s, p) => s + p.purse, 0);
const put = (g: Hope, i: number, more: object): Hope => ({ ...g, seats: g.seats.map((s, k) => (k === i ? { ...s, ...more } : s)) });

describe('the Game of Hope', () => {
  it("goes as the cartridge's own test plays it, 60 games", () => {
    let cards = new Set<number>();
    for (const turns of games) {
      let g = open(people(2));
      for (const [a, b, steps, heart, like, at0, at1, purse0, purse1, pot, stuck0, stuck1] of turns as number[][]) {
        const from = g.seats[g.turn]!.at;
        const worth = best(from, a!, b!);
        // Two moves can be as good as each other. Then either will do, if it comes to the same.
        if (worth !== like) expect(move(put(g, g.turn, { stuck: 0 }), worth).landed.at).toBe(move(put(g, g.turn, { stuck: 0 }), like!).landed.at);
        const h = held(g, a!, b!);
        expect(h.held).toBe(!steps);
        g = h.game;
        if (steps) { const m = move(g, steps, heart); g = m.game; cards.add(m.landed.to); }
        expect([...g.seats.map((s) => s.at), ...g.seats.map((s) => s.purse), g.pot, ...g.seats.map((s) => s.stuck)]).toEqual([at0, at1, purse0, purse1, pot, stuck0, stuck1]);
        if (!g.won) g = next(g);
      }
      expect(g.won).toBe(true);
    }
    expect(cards.size).toBe(35);      // every card but the first, which nobody can land on
  });

  it('ends for two, three and four, and never loses or makes a mark', () => {
    for (const n of [2, 3, 4]) {
      for (let i = 0; i < 300; i++) {
        let g = open(people(n)), turns = 0;
        for (let round = 0; round < 3; round++) {
          expect(marks(g)).toBe(16 * n);
          while (!g.won) {
            const a = 1 + below(6), b = 1 + below(6), h = held(g, a, b), all = choices(a, b);
            g = h.game;
            if (!h.held) g = move(g, i % 2 ? best(g.seats[g.turn]!.at, a, b) : all[below(all.length)]!, 28 + below(2)).game;
            expect(marks(g)).toBe(16 * n);
            expect(g.seats.every((s) => s.purse >= 0 && s.at >= 1 && s.at <= 36) && g.pot >= 0).toBe(true);
            if (!g.won) g = next(g);
            expect(++turns).toBeLessThan(3000);
          }
          expect(g.pot).toBe(0);
          const winner = g.turn;
          g = again(g);
          expect(g.turn).toBe((winner + 1) % n);
        }
      }
    }
  });

  it('counts back past the Cross, and the Anchor does not count that way', () => {
    expect(path(33, 5)).toEqual([34, 35, 36, 35, 34]);
    expect(ends(33, 4)).toEqual({ to: 35, back: true });
    const g = put(open(people(3)), 0, { at: 33 });
    expect(move(g, 4).landed).toMatchObject({ to: 35, at: 35, won: false, paid: 0 });
    expect(move(g, 2).landed).toMatchObject({ to: 35, won: true, paid: 18 });
  });

  it('holds you on three cards till a double, a visitor, or two throws', () => {
    for (const at of [8, 21, 36]) {
      let g = put(open(people(4)), 0, { at: at - 3 });
      g = move(g, 3).game;
      expect(g.seats[0]!.stuck).toBe(2);
      expect(held(g, 4, 4).held).toBe(false);
      const once = held(g, 1, 2), twice = held(once.game, 1, 2);
      expect([once.held, twice.held, held(twice.game, 1, 2).held]).toEqual([true, true, false]);
      const visited = move({ ...put(g, 2, { at: at - 5 }), turn: 2 }, 5).game;
      expect(visited.seats.map((s) => s.stuck)).toEqual([0, 0, 2, 0]);
    }
  });

  it('says what it does: each line has the marks and the card it sends you to', () => {
    for (const { number, game } of CARDS) {
      if (game.pay) expect(game.says).toContain(`${game.pay < 0 ? 'Pay' : 'Take'} ${Math.abs(game.pay)}`);
      if (typeof game.go === 'number') expect(game.says).toContain(`${CARDS[game.go - 1]!.name.replace('The', 'the')}, ${game.go}.`);
      if (game.go === 'wait') expect(game.says).toContain('Wait here.');
      expect(game.go === 'win').toBe(number === 35);
    }
  });
});

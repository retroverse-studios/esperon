import { describe, expect, it } from 'vitest';
import cases from './cases.json';
import { CARDS, COUNT, link, pair, tell, unlink, type Layout, type Reading } from '../src/core/reading';
import { below, dice, shuffle } from '../src/core/shuffle';
import { parse, voiced, VOICES, type Voice } from '../src/core/voices';

const TABLE: Exclude<Layout, 'cart'>[] = ['pair', 'three', 'nine', 'all'];
const deal = (layout: Layout): Reading => ({ layout, cards: shuffle().slice(0, COUNT[layout]), ...(layout === 'all' ? { me: 28 + below(2) } : {}) });

describe("the cartridge's readings", () => {
  it('open here and say the same, 600 of them', () => {
    for (const c of cases) {
      const r = unlink(c.code)!;
      expect(r.layout).toBe('cart');
      expect(r.me).toBe(c.me);
      const t = tell(r);
      expect(t.parts.flatMap((p) => p.at.map((i) => r.cards[i]))).toEqual(c.around);
      expect(t.parts.map((p) => p.says.toUpperCase())).toEqual(c.says);
      expect(t.tries.toUpperCase()).toBe(c.try);
      const rolls = [...c.key];
      expect(link(r, () => rolls.shift()!)).toBe(c.code);
    }
  });
});

describe('the shuffle', () => {
  it('puts every card in every place as often as any other', () => {
    const n = 36_000, seen = Array.from({ length: 36 }, () => new Array<number>(36).fill(0));
    for (let i = 0; i < n; i++) shuffle().forEach((c, place) => { seen[place]![c - 1]!++; });
    // 1000 expected in each of 1296 boxes. Chi-squared for each place, 35 degrees of freedom: 82 is one in a hundred thousand
    for (const row of seen) expect(row.reduce((s, v) => s + (v - n / 36) ** 2 / (n / 36), 0)).toBeLessThan(82);
  });
  it('throws away a roll that would favour the low numbers', () => {
    const rolls = [2 ** 32 - 1, 7];
    expect(below(5, () => rolls.shift()!)).toBe(2);
    expect(dice()).toBeLessThan(2 ** 32);
  });
});

describe('a reading', () => {
  it('has words for every card', () => {
    expect(CARDS.map((c) => c.number)).toEqual(Array.from({ length: 36 }, (_, i) => i + 1));
    for (const c of CARDS) for (const w of [c.name, c.means, c.thing, c.colour, c.tries, c.long, c.helps]) expect(w.length).toBeGreaterThan(2);
    expect(pair(27, 14)).toBe('A letter, and not quite honest.');
  });
  it('reads three cards as two pairs', () => {
    expect(tell({ layout: 'three', cards: [3, 14, 4] }).parts.map((p) => p.says)).toEqual([pair(3, 14), pair(14, 4)]);
  });
  it('reads round your card wherever it falls in the whole pack', () => {
    for (let place = 0; place < 36; place++) {
      const cards = shuffle().filter((c) => c !== 28); cards.splice(place, 0, 28);
      const t = tell({ layout: 'all', cards, me: 28 }), row = Math.floor(place / 6), column = place % 6;
      expect(t.around).toBe(place);
      expect(t.parts.map((p) => p.at.length > 0)).toEqual([column > 0, row > 0, row < 5, column < 5]);
      for (const p of t.parts) {
        for (const i of p.at) expect(Math.max(Math.abs(Math.floor(i / 6) - row), Math.abs((i % 6) - column))).toBe(1);
        expect(p.says).toMatch(/^[A-Z].*\.$/);
      }
      const used = t.parts.flatMap((p) => p.at);
      expect(new Set(used).size).toBe(used.length);
    }
  });
  it('refuses cards that do not make the layout', () => {
    expect(() => tell({ layout: 'pair', cards: [1, 1] })).toThrow();
    expect(() => tell({ layout: 'three', cards: [1, 2] })).toThrow();
    expect(() => tell({ layout: 'pair', cards: [1, 37] })).toThrow();
  });
});

describe('the voices', () => {
  const who = (Object.keys(VOICES) as Voice[]).filter((v) => v !== 'house'), files = import.meta.glob<string>('../src/core/voices/*.txt', { query: '?raw', import: 'default', eager: true });
  it('have words of their own for every card, and no two the same', () => {
    expect(who).toHaveLength(11); expect(Object.keys(files)).toHaveLength(11);
    for (const v of who) {
      const all = parse(files[`../src/core/voices/${v}.txt`]!); expect(all).toHaveLength(36); expect(new Set(all.flat()).size, v).toBe(108);
      for (const w of all) { expect(w[0]).toMatch(/^[A-Z].*,$/); expect(w[1]).toMatch(/^[a-z].*[.!?]$/); expect(w[2]).toMatch(/^[A-Z].*[.!?]$/); for (const t of w) expect(t).not.toMatch(/[—–|'"]|\s\s/); }
    }
  });
  it('give advice of their own for every card', () => {
    for (const c of CARDS) { const b = c.number === 1 ? 2 : 1; expect(new Set([...who, 'house' as Voice].map((v) => tell({ layout: 'pair', cards: [b, c.number] }, v).tries)).size, c.name).toBe(12); }
  });
  it('tell the same cards in the same places', () => {
    for (const layout of [...TABLE, 'cart'] as Layout[]) {
      const r = layout === 'cart' ? unlink(cases[0]!.code)! : deal(layout), house = tell(r), shape = (t: typeof house) => [t.around, ...t.parts.map((p) => [p.name, p.lies, p.at])];
      for (const v of who) { const t = tell(r, v); expect(shape(t)).toEqual(shape(house)); }
      expect(tell(r, 'house')).toEqual(house);
    }
  });
  it('are only these', () => { expect(voiced('pirate')).toBe(true); for (const v of ['', 'toString', null, 3]) expect(voiced(v)).toBe(false); });
});

describe('a link', () => {
  it('holds any reading, and looks different each time', () => {
    for (const layout of TABLE) {
      for (let i = 0; i < 300; i++) { const r = deal(layout); expect(unlink('#' + link(r))).toEqual(r); }
      const one = deal(layout);
      expect(new Set(Array.from({ length: 50 }, () => link(one))).size).toBeGreaterThan(45);
    }
  });
  it('is refused if nobody could have dealt it', () => {
    const bad: Reading[] = [{ layout: 'pair', cards: [5, 5] }, { layout: 'nine', cards: [1, 2, 3, 4, 5, 6, 7, 8, 8] }, { layout: 'all', cards: shuffle(), me: 3 }];
    for (const t of ['', '#', 'p', 'x123', 'p12', 'hello', '12345', 'P1234', ...bad.map((r) => link(r))]) expect(unlink(t)).toBeNull();
  });
});

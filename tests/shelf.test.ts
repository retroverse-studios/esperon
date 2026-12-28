import { describe, expect, it } from 'vitest';
import { inline, placeOf, same, title } from '../src/core/names';
import { link, type Reading } from '../src/core/reading';
import { back, inside, KEY, merge, NOTE, pack, put, read, take } from '../src/core/shelf';
import { shuffle } from '../src/core/shuffle';

const box = (start: Record<string, string> = {}) => ({ m: start, getItem(k: string) { return this.m[k] ?? null; }, setItem(k: string, v: string) { this.m[k] = v; } });
const TWO: Reading = { layout: 'pair', cards: [27, 14] }, ALL: Reading = { layout: 'all', cards: shuffle(), me: 29 };
const CART: Reading = { layout: 'cart', cards: [1, 2, 3, 4, 28, 6, 7, 8, 9], me: 28 };

describe('the names', () => {
  it('says what a reading is', () => {
    expect([TWO, ALL, CART, { layout: 'three', cards: [3, 2, 1] } as Reading, { layout: 'nine', cards: [1, 2, 3, 4, 5, 6, 7, 8, 9] } as Reading].map(title))
      .toEqual(['The Letter and the Fox', 'All 36, round the Lady', 'Nine cards, round the Gentleman', 'The Ship, the Clover and the Rider', 'Nine cards, round the Tree']);
    expect(inline(14)).toBe('the Fox');
  });
  it('knows one reading behind two links', () => {
    expect(same(link(TWO), link(TWO))).toBe(true);
    expect(same(link(TWO), link({ layout: 'pair', cards: [14, 27] }))).toBe(false);
    expect(same('nonsense', 'nonsense')).toBe(false);
  });
  it('knows a card’s address from a reading’s', () => {
    expect(['#cards', '#card-1', '#card-36', '#card-0', '#card-37', '#card-01', '', '#' + link(TWO)].map(placeOf)).toEqual(['all', 1, 36, null, null, null, null, null]);
  });
});

describe('the shelf', () => {
  it('saves, changes, deletes and puts back', () => {
    const b = box(), a = put(b, { id: null, code: link(TWO), asked: ' Beans? ', note: '' }), c = put(b, { id: null, code: link(ALL), asked: '', note: 'x' });
    expect(read(b).map((r) => r.id)).toEqual([c.id, a.id]);
    put(b, { ...a, note: 'They came up.' });
    expect(read(b)[1]).toEqual({ ...a, asked: 'Beans?', note: 'They came up.' });
    take(b, c.id);
    expect(read(b)).toHaveLength(1);
    back(b, c, 0);
    expect(read(b)[0]).toEqual(c);
    expect(inside(a.code)).toBe('The Letter and the Fox');
  });
  it('writes a file that can be read without the page, and takes it back, with nothing twice', () => {
    const b = box(), other = box();
    put(b, { id: null, code: link(TWO), asked: 'Beans?', note: 'A “note”\nof two lines' });
    put(b, { id: null, code: link(CART), asked: '', note: '' });
    const file = pack(read(b)), one = JSON.parse(file).reports[1].report;
    expect(one).toEqual({ cards: ['The Letter', 'The Fox'], says: [{ name: 'The pair', says: 'A letter, and not quite honest.' }], try: 'Check it twice.' });
    expect(merge(other, file)).toEqual({ added: 2, had: 0, bad: 0 });
    expect(merge(other, file)).toEqual({ added: 0, had: 2, bad: 0 });
    expect(read(other)).toEqual(read(b));
  });
  it('leaves out what is not a reading', () => {
    const b = box(), code = link(TWO), ok = { id: 'y', code, asked: 5, note: 'n'.repeat(NOTE + 9), saved: 'never', extra: '<b>' };
    const reports = [ok, null, 7, {}, { id: 5, code }, { id: '', code }, { id: 'a', code: '#' + code }, { id: 'b', code: 'p123' }, { id: 'c', code: code + '\n' }];
    expect(merge(b, JSON.stringify({ reports }))).toEqual({ added: 1, had: 0, bad: 8 });
    expect(Object.keys(read(b)[0]!)).toEqual(['id', 'code', 'asked', 'note', 'saved']);
    for (const t of ['not a file', '{}', '[]', 'null']) expect(() => merge(b, t)).toThrow();
    expect(read(box({ [KEY]: 'broken{' }))).toEqual([]);
  });
});

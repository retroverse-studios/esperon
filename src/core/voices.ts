/** Who tells it. The same ten as in the other Fortune Machines, with the cartridge's own voice and a straight one. The cards and what they stand for are the same in all of them. */
export const VOICES = {
  house: { label: 'House voice', by: '' },
  straight: { label: 'Straight, no jokes', by: 'Told straight.' },
  pirate: { label: 'Pirate captain', by: 'Told by a pirate captain.' },
  bard: { label: 'Shakespearean player', by: 'Told by a Shakespearean player.' },
  bubble: { label: 'Bubblegum bestie', by: 'Told by a bubblegum bestie.' },
  professor: { label: 'Emeritus professor', by: 'Told by an emeritus professor.' },
  politician: { label: 'Campaigning politician', by: 'Told by a campaigning politician.' },
  noir: { label: 'Noir detective', by: 'Told by a noir detective.' },
  grandma: { label: 'Loving grandmother', by: 'Told by a loving grandmother.' },
  sportscaster: { label: 'Sports commentator', by: 'Told by a sports commentator.' },
  robot: { label: 'Extremely literal robot', by: 'Told by an extremely literal robot.' },
  dj: { label: 'Late-night cosmic DJ', by: 'Told by a late-night cosmic DJ.' },
};
export type Voice = keyof typeof VOICES;
export const voiced = (v: unknown): v is Voice => typeof v === 'string' && Object.hasOwn(VOICES, v);

/** A voice is a text file with a line for each card: what it is when it comes first, how it colours the card before it, and something to try. */
export function parse(text: string): string[][] {
  return text.trim().split('\n').map((l, i) => {
    const m = /^(\d+): (.+,) \| (.+) \| (.+)$/.exec(l);
    if (!m || Number(m[1]) !== i + 1) throw new Error(`line ${i + 1} is not written the right way`);
    return m.slice(2).map((t) => t.replaceAll("'", '’'));
  });
}
const files = import.meta.glob<string>('./voices/*.txt', { query: '?raw', import: 'default', eager: true });
const ALL = Object.fromEntries(Object.entries(files).map(([path, text]) => [path.slice(9, -4), parse(text)]));
/** A voice's words for a card. The house has the cartridge's, and they are with the cards. */
export const words = (v: Voice, n: number) => ALL[v]?.[n - 1];

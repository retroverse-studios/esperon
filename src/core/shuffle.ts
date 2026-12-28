export type Roll = () => number;
/** 32 bits from the browser's own dice, the ones it uses for secrets. Fetched 256 at a time: each is used once. */
const cup = new Uint32Array(256);
let left = 0;
export const dice: Roll = () => {
  if (!left) left = crypto.getRandomValues(cup).length;
  return cup[--left]!;
};

/** A number below n, each as likely as any other: rolls that would favour the low ones are thrown away. */
export function below(n: number, roll: Roll = dice): number {
  const top = Math.floor(2 ** 32 / n) * n;
  for (;;) {
    const v = roll();
    if (v < top) return v % n;
  }
}

/** The 36 cards in any order at all, each as likely in any place. */
export function shuffle(roll: Roll = dice): number[] {
  const pack = Array.from({ length: 36 }, (_, i) => i + 1);
  for (let i = 35; i > 0; i--) {
    const j = below(i + 1, roll);
    [pack[i], pack[j]] = [pack[j]!, pack[i]!];
  }
  return pack;
}

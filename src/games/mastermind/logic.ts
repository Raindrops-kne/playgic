export const MM_COLORS = 6;
export const MM_SLOTS = 4;
export const MM_GUESSES = 10;

export function randomCode(rng: () => number = Math.random, unique = false, slots = MM_SLOTS): number[] {
  if (!unique) return Array.from({ length: slots }, () => Math.floor(rng() * MM_COLORS));
  const bag = Array.from({ length: MM_COLORS }, (_, index) => index);
  const code: number[] = [];
  while (code.length < slots && bag.length > 0) {
    const index = Math.floor(rng() * bag.length);
    code.push(bag.splice(index, 1)[0] ?? 0);
  }
  return code;
}

export function festivalReveal(secret: readonly number[], guess: readonly number[], known: readonly boolean[]): boolean[] {
  const next = known.slice();
  if (markGuess(secret, guess).hit < 2) return next;
  const slot = secret.findIndex((color, index) => !next[index] && guess[index] !== color);
  if (slot >= 0) next[slot] = true;
  return next;
}

export function markGuess(secret: readonly number[], guess: readonly number[]): { hit: number; blow: number } {
  let hit = 0;
  const restSecret: number[] = [];
  const restGuess: number[] = [];
  for (let index = 0; index < secret.length; index += 1) {
    if (secret[index] === guess[index]) hit += 1;
    else {
      restSecret.push(secret[index] ?? 0);
      restGuess.push(guess[index] ?? 0);
    }
  }
  let blow = 0;
  for (const color of restGuess) {
    const at = restSecret.indexOf(color);
    if (at >= 0) {
      blow += 1;
      restSecret.splice(at, 1);
    }
  }
  return { hit, blow };
}

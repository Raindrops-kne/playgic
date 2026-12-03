export const MM_COLORS = 6;
export const MM_SLOTS = 4;
export const MM_GUESSES = 10;

export function randomCode(rng: () => number = Math.random): number[] {
  return Array.from({ length: MM_SLOTS }, () => Math.floor(rng() * MM_COLORS));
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

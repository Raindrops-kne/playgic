export const TWENTY_SIX_ROUNDS = 13;

export function targetForRound(round: number): number {
  return (round % 6) + 1;
}

export function countTarget(dice: readonly number[], target: number): number {
  return dice.filter((die) => die === target).length;
}

/** 出目1個につき5点。累計26個以上で20点のボーナス。 */
export function scoreTwentySix(matches: number): number {
  return matches * 5 + (matches >= 26 ? 20 : 0);
}

export function rollTen(rng: () => number = Math.random, count = 10): number[] {
  return Array.from({ length: count }, () => 1 + Math.floor(rng() * 6));
}

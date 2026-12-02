export function nextSequence(previous: readonly number[], rng: () => number = Math.random): number[] {
  return [...previous, Math.floor(rng() * 9)];
}

export function sameSequence(expected: readonly number[], played: readonly number[]): boolean {
  return expected.length === played.length && expected.every((value, index) => value === played[index]);
}

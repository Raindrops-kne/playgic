export function nextSequence(previous: readonly number[], rng: () => number = Math.random, extra = 1): number[] {
  const next = previous.slice();
  const count = Math.max(1, extra);
  for (let step = 0; step < count; step += 1) next.push(Math.floor(rng() * 9));
  return next;
}

export function sameSequence(expected: readonly number[], played: readonly number[]): boolean {
  return expected.length === played.length && expected.every((value, index) => value === played[index]);
}

export function averageMs(samples: readonly number[]): number {
  if (samples.length === 0) return 0;
  return Math.round(samples.reduce((total, value) => total + value, 0) / samples.length);
}

export function waitMs(rng: () => number = Math.random): number {
  return 900 + Math.floor(rng() * 2600);
}

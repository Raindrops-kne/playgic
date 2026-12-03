export function averageMs(samples: readonly number[]): number {
  if (samples.length === 0) return 0;
  return Math.round(samples.reduce((total, value) => total + value, 0) / samples.length);
}

export function festivalAverage(samples: readonly number[]): number {
  let streak = 0;
  const adjusted = samples.map((ms) => {
    if (ms < 280) {
      streak += 1;
      return Math.round(ms / 2 ** Math.min(streak, 3));
    }
    streak = 0;
    return ms;
  });
  return averageMs(adjusted);
}

export function waitMs(rng: () => number = Math.random): number {
  return 900 + Math.floor(rng() * 2600);
}

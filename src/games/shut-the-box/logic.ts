export function combinations(tiles: readonly number[], target: number): number[][] {
  const numbers = [...tiles].sort((left, right) => left - right);
  const found: number[][] = [];
  const walk = (start: number, remain: number, picked: number[]) => {
    if (remain === 0) {
      found.push([...picked]);
      return;
    }
    for (let index = start; index < numbers.length; index += 1) {
      const value = numbers[index];
      if (value === undefined || value > remain) break;
      picked.push(value);
      walk(index + 1, remain - value, picked);
      picked.pop();
    }
  };
  walk(0, target, []);
  return found;
}

export function oneDieAllowed(tiles: readonly number[]): boolean {
  return tiles.length > 0 && Math.max(...tiles) <= 6;
}

export function chooseCombo(tiles: readonly number[], target: number): number[] {
  const found = combinations(tiles, target);
  found.sort((left, right) => {
    const weight = (combo: number[]) => combo.reduce((total, value) => total + value * value, 0) + combo.length;
    return weight(right) - weight(left);
  });
  return found[0] ?? [];
}

export function extendable(tiles: readonly number[], target: number, selected: readonly number[]): number[] {
  const selectedSum = selected.reduce((total, value) => total + value, 0);
  if (selectedSum > target) return [];
  const hints = new Set<number>();
  for (const combo of combinations(tiles, target)) {
    if (!selected.every((value) => combo.includes(value))) continue;
    for (const value of combo) if (!selected.includes(value)) hints.add(value);
  }
  return [...hints];
}

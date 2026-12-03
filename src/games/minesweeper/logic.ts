export interface MineRules {
  rows: number;
  cols: number;
  mines: number;
}

export const MINE_LEVELS: Record<'easy' | 'medium', MineRules> = {
  easy: { rows: 9, cols: 9, mines: 10 },
  medium: { rows: 12, cols: 12, mines: 22 },
};

export function neighborIndexes(index: number, cols: number, rows: number): number[] {
  const row = Math.floor(index / cols);
  const col = index % cols;
  const found: number[] = [];
  for (let deltaRow = -1; deltaRow <= 1; deltaRow += 1) {
    for (let deltaCol = -1; deltaCol <= 1; deltaCol += 1) {
      if (deltaRow === 0 && deltaCol === 0) continue;
      const nextRow = row + deltaRow;
      const nextCol = col + deltaCol;
      if (nextRow < 0 || nextCol < 0 || nextRow >= rows || nextCol >= cols) continue;
      found.push(nextRow * cols + nextCol);
    }
  }
  return found;
}

export function layMines(rules: MineRules, safe: number, rng: () => number = Math.random): number[] {
  const total = rules.rows * rules.cols;
  const chosen = new Set<number>();
  while (chosen.size < rules.mines) {
    const index = Math.floor(rng() * total);
    if (index !== safe) chosen.add(index);
  }
  return Array.from({ length: total }, (_, index) => {
    if (chosen.has(index)) return -1;
    return neighborIndexes(index, rules.cols, rules.rows).filter((near) => chosen.has(near)).length;
  });
}

export function revealFrom(counts: readonly number[], revealed: readonly boolean[], start: number, cols: number, rows: number): boolean[] {
  const next = revealed.slice();
  const stack = [start];
  while (stack.length > 0) {
    const index = stack.pop();
    if (index === undefined || next[index] || counts[index] === -1) continue;
    next[index] = true;
    if (counts[index] !== 0) continue;
    for (const near of neighborIndexes(index, cols, rows)) {
      if (!next[near] && counts[near] !== -1) stack.push(near);
    }
  }
  return next;
}

export function festivalRing(
  counts: readonly number[],
  before: readonly boolean[],
  after: readonly boolean[],
  cols: number,
  rows: number,
): boolean[] {
  const next = after.slice();
  for (let index = 0; index < next.length; index += 1) {
    if (!after[index] || before[index]) continue;
    for (const near of neighborIndexes(index, cols, rows)) {
      if (!next[near] && counts[near] !== -1) next[near] = true;
    }
  }
  return next;
}

export function mineCleared(counts: readonly number[], revealed: readonly boolean[]): boolean {
  return counts.every((count, index) => count === -1 || revealed[index] === true);
}

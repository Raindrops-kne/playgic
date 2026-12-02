export type SlideDir = 'left' | 'right' | 'up' | 'down';

export function slideRow(row: readonly number[]): { row: number[]; score: number } {
  const compact = row.filter((value) => value > 0);
  const next: number[] = [];
  let score = 0;
  for (let index = 0; index < compact.length; index += 1) {
    const current = compact[index] ?? 0;
    if (current > 0 && current === compact[index + 1]) {
      next.push(current * 2);
      score += current * 2;
      index += 1;
    } else if (current > 0) next.push(current);
  }
  while (next.length < row.length) next.push(0);
  return { row: next, score };
}

export function slideBoard(board: readonly number[], dir: SlideDir, size = 4): { board: number[]; score: number; moved: boolean } {
  const next = Array.from({ length: size * size }, () => 0);
  let score = 0;
  for (let line = 0; line < size; line += 1) {
    const source: number[] = [];
    for (let step = 0; step < size; step += 1) {
      if (dir === 'left') source.push(board[line * size + step] ?? 0);
      if (dir === 'right') source.push(board[line * size + (size - 1 - step)] ?? 0);
      if (dir === 'up') source.push(board[step * size + line] ?? 0);
      if (dir === 'down') source.push(board[(size - 1 - step) * size + line] ?? 0);
    }
    const slid = slideRow(source);
    score += slid.score;
    for (let step = 0; step < size; step += 1) {
      const value = slid.row[step] ?? 0;
      if (dir === 'left') next[line * size + step] = value;
      if (dir === 'right') next[line * size + (size - 1 - step)] = value;
      if (dir === 'up') next[step * size + line] = value;
      if (dir === 'down') next[(size - 1 - step) * size + line] = value;
    }
  }
  return { board: next, score, moved: next.some((value, index) => value !== board[index]) };
}

export function emptyCells(board: readonly number[]): number[] {
  return board.flatMap((value, index) => (value === 0 ? [index] : []));
}

export function spawnTile(board: readonly number[], rng: () => number = Math.random): number[] {
  const spots = emptyCells(board);
  if (spots.length === 0) return board.slice();
  const index = spots[Math.floor(rng() * spots.length)] ?? spots[0]!;
  const next = board.slice();
  next[index] = rng() < 0.9 ? 2 : 4;
  return next;
}

export function canSlide(board: readonly number[], size = 4): boolean {
  return (['left', 'right', 'up', 'down'] as const).some((dir) => slideBoard(board, dir, size).moved);
}

export function reachedTarget(board: readonly number[], target = 2048): boolean {
  return board.some((value) => value >= target);
}

export function newBoard(rng: () => number = Math.random): number[] {
  return spawnTile(spawnTile(Array.from({ length: 16 }, () => 0), rng), rng);
}

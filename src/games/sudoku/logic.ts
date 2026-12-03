export type Difficulty = 'easy' | 'medium' | 'hard';

const GIVENS: Record<Difficulty, number> = { easy: 40, medium: 32, hard: 26 };

export function boxIndex(index: number): number {
  const row = Math.floor(index / 9);
  const col = index % 9;
  return Math.floor(row / 3) * 3 + Math.floor(col / 3);
}

export function peers(index: number): number[] {
  const row = Math.floor(index / 9);
  const col = index % 9;
  const found = new Set<number>();
  for (let cursor = 0; cursor < 9; cursor += 1) {
    found.add(row * 9 + cursor);
    found.add(cursor * 9 + col);
    const boxRow = Math.floor(row / 3) * 3 + Math.floor(cursor / 3);
    const boxCol = Math.floor(col / 3) * 3 + (cursor % 3);
    found.add(boxRow * 9 + boxCol);
  }
  found.delete(index);
  return [...found];
}

export function allows(board: readonly number[], index: number, value: number): boolean {
  if (value < 1 || value > 9) return false;
  return peers(index).every((peer) => board[peer] !== value);
}

export function conflictCells(board: readonly number[]): number[] {
  const bad = new Set<number>();
  for (let index = 0; index < 81; index += 1) {
    const value = board[index] ?? 0;
    if (value === 0) continue;
    if (peers(index).some((peer) => board[peer] === value)) bad.add(index);
  }
  return [...bad];
}

function boxCells(index: number): number[] {
  const startRow = Math.floor(Math.floor(index / 9) / 3) * 3;
  const startCol = Math.floor((index % 9) / 3) * 3;
  const cells: number[] = [];
  for (let row = 0; row < 3; row += 1) {
    for (let col = 0; col < 3; col += 1) cells.push((startRow + row) * 9 + startCol + col);
  }
  return cells;
}

export function festivalEcho(board: readonly number[], origin: number): number[] {
  const next = board.slice();
  const queue = [origin];
  while (queue.length > 0) {
    const index = queue.shift();
    if (index === undefined) break;
    const box = boxCells(index);
    for (let digit = 1; digit <= 9; digit += 1) {
      if (box.some((cell) => next[cell] === digit)) continue;
      const homes = box.filter((cell) => next[cell] === 0 && allows(next, cell, digit));
      if (homes.length !== 1) continue;
      const cell = homes[0]!;
      next[cell] = digit;
      queue.push(cell);
    }
  }
  return next;
}

export function isSolved(board: readonly number[]): boolean {
  if (board.length !== 81 || board.some((value) => value < 1 || value > 9)) return false;
  return conflictCells(board).length === 0;
}

export function solutionCount(board: readonly number[], limit = 2): number {
  const grid = board.slice();
  let found = 0;
  const walk = (): boolean => {
    const index = grid.findIndex((value) => value === 0);
    if (index < 0) {
      found += 1;
      return found >= limit;
    }
    for (let value = 1; value <= 9; value += 1) {
      if (!allows(grid, index, value)) continue;
      grid[index] = value;
      if (walk()) return true;
      grid[index] = 0;
    }
    return false;
  };
  walk();
  return found;
}

function fill(rng: () => number): number[] | null {
  const grid = Array.from({ length: 81 }, () => 0);
  const walk = (index: number): boolean => {
    if (index === 81) return true;
    const digits = [1, 2, 3, 4, 5, 6, 7, 8, 9];
    for (let cursor = digits.length - 1; cursor > 0; cursor -= 1) {
      const swap = Math.floor(rng() * (cursor + 1));
      const current = digits[cursor]!;
      digits[cursor] = digits[swap]!;
      digits[swap] = current;
    }
    for (const value of digits) {
      if (!allows(grid, index, value)) continue;
      grid[index] = value;
      if (walk(index + 1)) return true;
      grid[index] = 0;
    }
    return false;
  };
  return walk(0) ? grid : null;
}

export function generateSudoku(difficulty: Difficulty, rng: () => number = Math.random): { puzzle: number[]; solution: number[] } {
  const solution = fill(rng) ?? fill(Math.random);
  if (!solution) throw new Error('sudoku fill failed');
  const puzzle = solution.slice();
  const order = solution.map((_, index) => index);
  for (let cursor = order.length - 1; cursor > 0; cursor -= 1) {
    const swap = Math.floor(rng() * (cursor + 1));
    const current = order[cursor]!;
    order[cursor] = order[swap]!;
    order[swap] = current;
  }
  let givens = 81;
  for (const index of order) {
    if (givens <= GIVENS[difficulty]) break;
    const previous = puzzle[index] ?? 0;
    puzzle[index] = 0;
    if (solutionCount(puzzle, 2) === 1) givens -= 1;
    else puzzle[index] = previous;
  }
  return { puzzle, solution };
}

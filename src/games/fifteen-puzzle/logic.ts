export function inversionCount(board: readonly number[]): number {
  const tiles = board.filter((value) => value !== 0);
  let count = 0;
  for (let left = 0; left < tiles.length; left += 1) {
    for (let right = left + 1; right < tiles.length; right += 1) {
      if ((tiles[left] ?? 0) > (tiles[right] ?? 0)) count += 1;
    }
  }
  return count;
}

export function blankRowFromBottom(board: readonly number[], size = 4): number {
  const index = board.indexOf(0);
  return size - Math.floor(index / size);
}

export function isSolvable(board: readonly number[], size = 4): boolean {
  const parity = inversionCount(board) + (size % 2 === 0 ? blankRowFromBottom(board, size) : 0);
  return size % 2 === 1 ? inversionCount(board) % 2 === 0 : parity % 2 === 1;
}

export function solvedBoard(size = 4): number[] {
  return Array.from({ length: size * size }, (_, index) => (index + 1) % (size * size));
}

export function legalTiles(board: readonly number[], size = 4): number[] {
  const blank = board.indexOf(0);
  const row = Math.floor(blank / size);
  const col = blank % size;
  const moves: number[] = [];
  if (row > 0) moves.push(blank - size);
  if (row < size - 1) moves.push(blank + size);
  if (col > 0) moves.push(blank - 1);
  if (col < size - 1) moves.push(blank + 1);
  return moves;
}

export function slideTile(board: readonly number[], index: number, size = 4): number[] | null {
  if (!legalTiles(board, size).includes(index)) return null;
  const next = board.slice();
  const blank = next.indexOf(0);
  next[blank] = next[index] ?? 0;
  next[index] = 0;
  return next;
}

export function festivalHop(board: readonly number[], size = 4): number[] {
  const next = board.slice();
  const solvedRow = (row: number) => {
    for (let col = 0; col < size; col += 1) {
      if (next[row * size + col] !== row * size + col + 1) return false;
    }
    return true;
  };
  if (!Array.from({ length: size }, (_, row) => solvedRow(row)).some(Boolean)) return next;
  const blank = next.indexOf(0);
  for (const index of legalTiles(next, size)) {
    const tile = next[index] ?? 0;
    if (tile > 0 && tile - 1 === blank && !solvedRow(Math.floor(index / size))) {
      next[blank] = tile;
      next[index] = 0;
      return next;
    }
  }
  return next;
}

export function isSolvedBoard(board: readonly number[], size = 4): boolean {
  return solvedBoard(size).every((value, index) => value === board[index]);
}

export function shuffleFifteen(rng: () => number = Math.random, size = 4): number[] {
  const values = solvedBoard(size);
  for (let index = values.length - 1; index > 0; index -= 1) {
    const swap = Math.floor(rng() * (index + 1));
    const current = values[index]!;
    values[index] = values[swap]!;
    values[swap] = current;
  }
  if (!isSolvable(values, size)) {
    const first = values.findIndex((value) => value > 0);
    const second = values.findIndex((value, index) => value > 0 && index !== first);
    const left = values[first] ?? 1;
    values[first] = values[second] ?? 2;
    values[second] = left;
  }
  if (isSolvedBoard(values, size)) {
    const move = legalTiles(values, size)[0];
    return move === undefined ? values : slideTile(values, move, size) ?? values;
  }
  return values;
}

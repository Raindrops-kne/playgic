export function toggleLight(board: readonly boolean[], size: number, index: number, star = false): boolean[] {
  const next = board.slice();
  const row = Math.floor(index / size);
  const col = index % size;
  const deltas: Array<readonly [number, number]> = [
    [0, 0],
    [1, 0],
    [-1, 0],
    [0, 1],
    [0, -1],
  ];
  if (star) deltas.push([1, 1], [1, -1], [-1, 1], [-1, -1]);
  for (const [deltaRow, deltaCol] of deltas) {
    const nextRow = row + deltaRow;
    const nextCol = col + deltaCol;
    if (nextRow < 0 || nextCol < 0 || nextRow >= size || nextCol >= size) continue;
    const at = nextRow * size + nextCol;
    next[at] = !next[at];
  }
  return next;
}

export function generateLights(size: number, rng: () => number = Math.random, star = false): boolean[] {
  let board = Array.from({ length: size * size }, () => false);
  const presses = new Set<number>();
  const count = 1 + Math.floor(rng() * (size * size));
  while (presses.size < count) presses.add(Math.floor(rng() * size * size));
  for (const index of presses) board = toggleLight(board, size, index, star);
  if (board.every((on) => !on)) board = toggleLight(board, size, 0, star);
  return board;
}

export function lightsCleared(board: readonly boolean[]): boolean {
  return board.every((on) => !on);
}

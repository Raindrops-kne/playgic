const DIRS = [
  [-1, 0],
  [0, 1],
  [1, 0],
  [0, -1],
] as const;

export interface ShisenBoard {
  grid: number[][];
  rows: number;
  cols: number;
}

export function findPath(
  grid: readonly (readonly number[])[],
  start: [number, number],
  end: [number, number],
  maxTurns = 2,
): [number, number][] | null {
  const rows = grid.length;
  const cols = grid[0]?.length ?? 0;
  const [startRow, startCol] = start;
  const [endRow, endCol] = end;
  const symbol = grid[startRow]?.[startCol] ?? 0;
  if (symbol === 0 || symbol !== grid[endRow]?.[endCol] || (startRow === endRow && startCol === endCol)) return null;
  const queue: { row: number; col: number; dir: number; turns: number; path: [number, number][] }[] = [
    { row: startRow, col: startCol, dir: -1, turns: -1, path: [[startRow, startCol]] },
  ];
  const seen = new Set<string>();
  while (queue.length > 0) {
    const node = queue.shift();
    if (!node) break;
    for (let dir = 0; dir < DIRS.length; dir += 1) {
      const turns = node.dir === -1 || dir === node.dir ? Math.max(node.turns, 0) : node.turns + 1;
      if (node.dir !== -1 && turns > maxTurns) continue;
      const step = DIRS[dir];
      if (!step) continue;
      const row = node.row + step[0];
      const col = node.col + step[1];
      if (row < 0 || col < 0 || row >= rows || col >= cols) continue;
      const key = `${row},${col},${dir},${turns}`;
      if (seen.has(key)) continue;
      if (row === endRow && col === endCol) return [...node.path, [row, col]];
      if ((grid[row]?.[col] ?? 0) !== 0) continue;
      seen.add(key);
      queue.push({ row, col, dir, turns, path: [...node.path, [row, col]] });
    }
  }
  return null;
}

export function firstPair(grid: readonly (readonly number[])[], maxTurns = 2): [[number, number], [number, number]] | null {
  const cells: [number, number][] = [];
  grid.forEach((row, rowIndex) => {
    row.forEach((value, colIndex) => {
      if (value > 0) cells.push([rowIndex, colIndex]);
    });
  });
  for (let left = 0; left < cells.length; left += 1) {
    for (let right = left + 1; right < cells.length; right += 1) {
      const a = cells[left];
      const b = cells[right];
      if (!a || !b) continue;
      if ((grid[a[0]]?.[a[1]] ?? 0) !== (grid[b[0]]?.[b[1]] ?? 0)) continue;
      if (findPath(grid, a, b, maxTurns)) return [a, b];
    }
  }
  return null;
}

function shuffleValues(values: number[], rng: () => number): number[] {
  const next = values.slice();
  for (let index = next.length - 1; index > 0; index -= 1) {
    const swap = Math.floor(rng() * (index + 1));
    const current = next[index]!;
    next[index] = next[swap]!;
    next[swap] = current;
  }
  return next;
}

export function dealShisen(rows = 6, cols = 8, rng: () => number = Math.random): ShisenBoard {
  const kinds = (rows * cols) / 4;
  const bag: number[] = [];
  for (let symbol = 1; symbol <= kinds; symbol += 1) bag.push(symbol, symbol, symbol, symbol);
  for (let attempt = 0; attempt < 30; attempt += 1) {
    const values = shuffleValues(bag, rng);
    const grid = Array.from({ length: rows + 2 }, () => Array.from({ length: cols + 2 }, () => 0));
    values.forEach((value, index) => {
      const row = 1 + Math.floor(index / cols);
      const col = 1 + (index % cols);
      const line = grid[row];
      if (line) line[col] = value;
    });
    if (firstPair(grid)) return { grid, rows, cols };
  }
  const grid = Array.from({ length: rows + 2 }, (_, row) =>
    Array.from({ length: cols + 2 }, (__, col) => (row > 0 && col > 0 && row <= rows && col <= cols ? bag[(row - 1) * cols + (col - 1)] ?? 0 : 0)),
  );
  return { grid, rows, cols };
}

export function clearTiles(
  grid: readonly (readonly number[])[],
  a: [number, number],
  b: [number, number],
  maxTurns = 2,
  festival = false,
): number[][] | null {
  if (!findPath(grid, a, b, maxTurns)) return null;
  const next = grid.map((row) => row.slice());
  const tile = next[a[0]]?.[a[1]] ?? 0;
  if (festival && tile > 0) {
    for (const row of next) {
      for (let col = 0; col < row.length; col += 1) if (row[col] === tile) row[col] = 0;
    }
    return next;
  }
  const left = next[a[0]];
  const right = next[b[0]];
  if (left) left[a[1]] = 0;
  if (right) right[b[1]] = 0;
  return next;
}

export function shisenCleared(grid: readonly (readonly number[])[]): boolean {
  return grid.every((row) => row.every((value) => value === 0));
}

export const SHISEN_GLYPH = ['', '一', '二', '三', '四', '五', '六', '七', '八', '九', '十', '東', '南', '西', '北'] as const;

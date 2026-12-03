export const BAGH_GOATS = 20;

export function baghLinked(a: number, b: number): boolean {
  const ar = Math.floor(a / 5);
  const ac = a % 5;
  const br = Math.floor(b / 5);
  const bc = b % 5;
  const dr = Math.abs(ar - br);
  const dc = Math.abs(ac - bc);
  if (dr + dc === 1) return true;
  if (dr !== 1 || dc !== 1) return false;
  const top = Math.min(ar, br);
  const left = Math.min(ac, bc);
  const slash = ar - br === ac - bc;
  return slash ? (top + left) % 2 === 0 : (top + left) % 2 === 1;
}

export function baghStart(): number[] {
  const board = Array<number>(25).fill(0);
  board[0] = 2;
  board[4] = 2;
  board[20] = 2;
  board[24] = 2;
  return board;
}

function neighbors(index: number): number[] {
  const found: number[] = [];
  for (let other = 0; other < 25; other += 1) if (baghLinked(index, other)) found.push(other);
  return found;
}

export function tigerMoves(board: readonly number[]): Array<{ from: number; to: number; capture: number }> {
  const moves: Array<{ from: number; to: number; capture: number }> = [];
  for (let from = 0; from < 25; from += 1) {
    if (board[from] !== 2) continue;
    for (const over of neighbors(from)) {
      if (board[over] === 0) moves.push({ from, to: over, capture: -1 });
      if (board[over] !== 1) continue;
      const fr = Math.floor(from / 5);
      const fc = from % 5;
      const or = Math.floor(over / 5);
      const oc = over % 5;
      const tr = or + (or - fr);
      const tc = oc + (oc - fc);
      if (tr < 0 || tc < 0 || tr > 4 || tc > 4) continue;
      const to = tr * 5 + tc;
      if (board[to] === 0 && baghLinked(over, to)) moves.push({ from, to, capture: over });
    }
  }
  return moves;
}

export function goatPlaces(board: readonly number[]): number[] {
  return board.flatMap((cell, index) => (cell === 0 ? [index] : []));
}

export function goatSteps(board: readonly number[]): Array<{ from: number; to: number }> {
  const moves: Array<{ from: number; to: number }> = [];
  for (let from = 0; from < 25; from += 1) {
    if (board[from] !== 1) continue;
    for (const to of neighbors(from)) if (board[to] === 0) moves.push({ from, to });
  }
  return moves;
}

export function applyBagh(board: readonly number[], from: number, to: number, capture = -1): number[] {
  const next = board.slice();
  next[to] = next[from] ?? 0;
  next[from] = 0;
  if (capture >= 0) next[capture] = 0;
  return next;
}

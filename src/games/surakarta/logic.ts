export const S_SIZE = 6;

const ARCS = new Map<number, number[]>();
function linkArc(a: number, b: number): void {
  ARCS.set(a, [...(ARCS.get(a) ?? []), b]);
  ARCS.set(b, [...(ARCS.get(b) ?? []), a]);
}
for (let k = 1; k <= 3; k += 1) {
  linkArc(k, k * 6);
  linkArc(5 - k, k * 6 + 5);
  linkArc(5 * 6 + k, (5 - k) * 6);
  linkArc(5 * 6 + (5 - k), (5 - k) * 6 + 5);
}

function orthogonal(index: number): number[] {
  const row = Math.floor(index / S_SIZE);
  const col = index % S_SIZE;
  const found: number[] = [];
  if (row > 0) found.push(index - S_SIZE);
  if (row < 5) found.push(index + S_SIZE);
  if (col > 0) found.push(index - 1);
  if (col < 5) found.push(index + 1);
  return found;
}

export function surakartaStart(): number[] {
  const board = Array<number>(36).fill(0);
  for (let index = 0; index < 12; index += 1) board[index] = 1;
  for (let index = 24; index < 36; index += 1) board[index] = 2;
  return board;
}

export function suraSteps(board: readonly number[], from: number, orthogonalOnly = false): number[] {
  if (orthogonalOnly) return orthogonal(from).filter((index) => board[index] === 0);
  const row = Math.floor(from / S_SIZE);
  const col = from % S_SIZE;
  const found: number[] = [];
  for (let dr = -1; dr <= 1; dr += 1) {
    for (let dc = -1; dc <= 1; dc += 1) {
      if (dr === 0 && dc === 0) continue;
      const nextRow = row + dr;
      const nextCol = col + dc;
      if (nextRow < 0 || nextCol < 0 || nextRow >= S_SIZE || nextCol >= S_SIZE) continue;
      const index = nextRow * S_SIZE + nextCol;
      if (board[index] === 0) found.push(index);
    }
  }
  return found;
}

export function suraBurst(board: readonly number[], to: number, seat: 1 | 2): number[] {
  return orthogonal(to).filter((index) => {
    const cell = board[index] ?? 0;
    return cell !== 0 && cell !== seat;
  });
}

export function suraCapture(board: readonly number[], from: number, seat: 1 | 2): number[] {
  const seen = new Set<string>();
  const queue: Array<{ index: number; used: boolean }> = [{ index: from, used: false }];
  const hits: number[] = [];
  seen.add(`${from}:0`);
  while (queue.length) {
    const current = queue.shift()!;
    const nexts = [...orthogonal(current.index), ...(ARCS.get(current.index) ?? [])];
    for (const next of nexts) {
      const used = current.used || (ARCS.get(current.index) ?? []).includes(next);
      const key = `${next}:${used ? 1 : 0}`;
      if (seen.has(key)) continue;
      const cell = board[next] ?? 0;
      if (cell === 0) {
        seen.add(key);
        queue.push({ index: next, used });
      } else if (used && cell !== seat && cell !== 0) hits.push(next);
    }
  }
  return [...new Set(hits)];
}

export function applySura(board: readonly number[], from: number, to: number): number[] {
  const next = board.slice();
  next[to] = next[from] ?? 0;
  next[from] = 0;
  return next;
}

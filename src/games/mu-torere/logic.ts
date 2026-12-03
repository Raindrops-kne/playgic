export function muStart(): number[] {
  return [1, 1, 1, 1, 2, 2, 2, 2, 0];
}

function neighbors(index: number): number[] {
  if (index === 8) return [0, 1, 2, 3, 4, 5, 6, 7];
  return [(index + 7) % 8, (index + 1) % 8, 8];
}

export function muMoves(board: readonly number[], seat: 1 | 2): Array<{ from: number; to: number }> {
  const moves: Array<{ from: number; to: number }> = [];
  for (let from = 0; from < 9; from += 1) {
    if (board[from] !== seat) continue;
    for (const to of neighbors(from)) {
      if (board[to] !== 0) continue;
      if (to === 8) {
        const left = board[(from + 7) % 8] ?? 0;
        const right = board[(from + 1) % 8] ?? 0;
        if (left !== (seat === 1 ? 2 : 1) && right !== (seat === 1 ? 2 : 1)) continue;
      }
      moves.push({ from, to });
    }
  }
  return moves;
}

export function applyMu(board: readonly number[], from: number, to: number): number[] {
  const next = board.slice();
  next[to] = next[from] ?? 0;
  next[from] = 0;
  return next;
}

const memo = new Map<string, number>();

function score(board: readonly number[], seat: 1 | 2, depth: number): number {
  const key = `${board.join('')}:${seat}:${depth}`;
  const cached = memo.get(key);
  if (cached !== undefined) return cached;
  const moves = muMoves(board, seat);
  if (!moves.length) {
    memo.set(key, seat === 1 ? -1 : 1);
    return seat === 1 ? -1 : 1;
  }
  if (depth === 0) {
    memo.set(key, 0);
    return 0;
  }
  let best = seat === 1 ? -2 : 2;
  for (const move of moves) {
    const value = score(applyMu(board, move.from, move.to), seat === 1 ? 2 : 1, depth - 1);
    if (seat === 1 ? value > best : value < best) best = value;
    if ((seat === 1 && best === 1) || (seat === 2 && best === -1)) break;
  }
  memo.set(key, best);
  return best;
}

export function muBest(board: readonly number[], seat: 1 | 2): { from: number; to: number } | null {
  const moves = muMoves(board, seat);
  if (!moves.length) return null;
  let best = moves[0]!;
  let bestScore = seat === 1 ? -2 : 2;
  for (const move of moves) {
    const value = score(applyMu(board, move.from, move.to), seat === 1 ? 2 : 1, 7);
    if (seat === 1 ? value > bestScore : value < bestScore) {
      best = move;
      bestScore = value;
    }
  }
  return best;
}

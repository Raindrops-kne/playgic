export function muStart(): number[] {
  return [1, 1, 1, 1, 2, 2, 2, 2, 0];
}

function neighbors(index: number): number[] {
  if (index === 8) return [0, 1, 2, 3, 4, 5, 6, 7];
  return [(index + 7) % 8, (index + 1) % 8, 8];
}

export function muMoves(
  board: readonly number[],
  seat: 1 | 2,
  freeCenter = false,
): Array<{ from: number; to: number }> {
  const moves: Array<{ from: number; to: number }> = [];
  for (let from = 0; from < 9; from += 1) {
    if (board[from] !== seat) continue;
    for (const to of neighbors(from)) {
      if (board[to] !== 0) continue;
      if (to === 8 && !freeCenter) {
        const left = board[(from + 7) % 8] ?? 0;
        const right = board[(from + 1) % 8] ?? 0;
        if (left !== (seat === 1 ? 2 : 1) && right !== (seat === 1 ? 2 : 1)) continue;
      }
      moves.push({ from, to });
    }
  }
  return moves;
}

/** 中央に入ったあと、隣の相手を外周の空きへ弾く。 */
export function muPush(board: readonly number[], seat: 1 | 2): number[] {
  const foe = seat === 1 ? 2 : 1;
  const next = board.slice();
  for (let index = 0; index < 8; index += 1) {
    if (next[index] !== foe) continue;
    const left = (index + 7) % 8;
    const right = (index + 1) % 8;
    if (next[left] === 0) {
      next[left] = foe;
      next[index] = 0;
      return next;
    }
    if (next[right] === 0) {
      next[right] = foe;
      next[index] = 0;
      return next;
    }
  }
  return next;
}

export function applyMu(board: readonly number[], from: number, to: number): number[] {
  const next = board.slice();
  next[to] = next[from] ?? 0;
  next[from] = 0;
  return next;
}

const memo = new Map<string, number>();

function score(board: readonly number[], seat: 1 | 2, depth: number, freeCenter: boolean): number {
  const key = `${board.join('')}:${seat}:${depth}:${freeCenter ? 1 : 0}`;
  const cached = memo.get(key);
  if (cached !== undefined) return cached;
  const moves = muMoves(board, seat, freeCenter);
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
    const value = score(applyMu(board, move.from, move.to), seat === 1 ? 2 : 1, depth - 1, freeCenter);
    if (seat === 1 ? value > best : value < best) best = value;
    if ((seat === 1 && best === 1) || (seat === 2 && best === -1)) break;
  }
  memo.set(key, best);
  return best;
}

export function muBest(
  board: readonly number[],
  seat: 1 | 2,
  freeCenter = false,
): { from: number; to: number } | null {
  const moves = muMoves(board, seat, freeCenter);
  if (!moves.length) return null;
  let best = moves[0]!;
  let bestScore = seat === 1 ? -2 : 2;
  for (const move of moves) {
    const value = score(applyMu(board, move.from, move.to), seat === 1 ? 2 : 1, 7, freeCenter);
    if (seat === 1 ? value > bestScore : value < bestScore) {
      best = move;
      bestScore = value;
    }
  }
  return best;
}

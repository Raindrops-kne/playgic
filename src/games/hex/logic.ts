export const HEX_DIRS: ReadonlyArray<readonly [number, number]> = [
  [1, 0],
  [1, -1],
  [0, -1],
  [-1, 0],
  [-1, 1],
  [0, 1],
];

export function hexIndex(q: number, r: number, size: number): number {
  return r * size + q;
}

export function hexNeighbors(index: number, size: number): number[] {
  const q = index % size;
  const r = Math.floor(index / size);
  const found: number[] = [];
  for (const [dq, dr] of HEX_DIRS) {
    const nq = q + dq;
    const nr = r + dr;
    if (nq >= 0 && nr >= 0 && nq < size && nr < size) found.push(hexIndex(nq, nr, size));
  }
  return found;
}

export function festivalBuddy(board: readonly number[], index: number, size: number): number | null {
  return hexNeighbors(index, size).find((near) => board[near] === 0) ?? null;
}

export function hexWinner(board: readonly number[], size: number): 0 | 1 | 2 {
  if (reaches(board, size, 1)) return 1;
  if (reaches(board, size, 2)) return 2;
  return 0;
}

function reaches(board: readonly number[], size: number, player: number): boolean {
  const start: number[] = [];
  const goal = new Set<number>();
  for (let line = 0; line < size; line += 1) {
    if (player === 1) {
      const left = hexIndex(0, line, size);
      const right = hexIndex(size - 1, line, size);
      if (board[left] === 1) start.push(left);
      if (board[right] === 1) goal.add(right);
    } else {
      const top = hexIndex(line, 0, size);
      const bottom = hexIndex(line, size - 1, size);
      if (board[top] === 2) start.push(top);
      if (board[bottom] === 2) goal.add(bottom);
    }
  }
  const seen = new Set<number>(start);
  const queue = [...start];
  while (queue.length > 0) {
    const current = queue.shift();
    if (current === undefined) break;
    if (goal.has(current)) return true;
    for (const next of hexNeighbors(current, size)) {
      if (seen.has(next) || board[next] !== player) continue;
      seen.add(next);
      queue.push(next);
    }
  }
  return false;
}

export function bridgeDistance(board: readonly number[], size: number, player: number): number {
  const opponent = player === 1 ? 2 : 1;
  const dist = Array<number>(size * size).fill(999);
  const deque: number[] = [];
  const visit = (index: number, cost: number) => {
    if (cost >= (dist[index] ?? 999)) return;
    dist[index] = cost;
    if (cost === 0) deque.unshift(index);
    else deque.push(index);
  };
  for (let line = 0; line < size; line += 1) {
    const index = player === 1 ? hexIndex(0, line, size) : hexIndex(line, 0, size);
    if (board[index] === opponent) continue;
    visit(index, board[index] === player ? 0 : 1);
  }
  while (deque.length > 0) {
    const current = deque.shift();
    if (current === undefined) break;
    for (const next of hexNeighbors(current, size)) {
      if (board[next] === opponent) continue;
      const step = board[next] === player ? 0 : 1;
      visit(next, (dist[current] ?? 999) + step);
    }
  }
  let best = 999;
  for (let line = 0; line < size; line += 1) {
    const index = player === 1 ? hexIndex(size - 1, line, size) : hexIndex(line, size - 1, size);
    best = Math.min(best, dist[index] ?? 999);
  }
  return best;
}

function place(board: readonly number[], index: number, player: number): number[] {
  const next = board.slice();
  next[index] = player;
  return next;
}

export function hexMove(board: readonly number[], size: number, player: number): number {
  const empties: number[] = [];
  board.forEach((cell, index) => {
    if (cell === 0) empties.push(index);
  });
  for (const index of empties) {
    if (hexWinner(place(board, index, player), size) === player) return index;
  }
  const opponent = player === 1 ? 2 : 1;
  const ranked = empties
    .map((index) => {
      const mine = bridgeDistance(place(board, index, player), size, player);
      const theirs = bridgeDistance(place(board, index, player), size, opponent);
      return { index, score: theirs - mine };
    })
    .sort((left, right) => right.score - left.score)
    .slice(0, 8);
  let best = ranked[0]?.index ?? empties[0] ?? 0;
  let bestScore = -Infinity;
  for (const candidate of ranked) {
    const after = place(board, candidate.index, player);
    if (hexWinner(after, size) === player) return candidate.index;
    const replies = empties
      .filter((index) => index !== candidate.index)
      .map((index) => {
        const reply = place(after, index, opponent);
        return bridgeDistance(reply, size, player) - bridgeDistance(reply, size, opponent);
      })
      .sort((left, right) => left - right);
    const worst = replies[0] ?? bridgeDistance(after, size, opponent) - bridgeDistance(after, size, player);
    if (worst > bestScore) {
      bestScore = worst;
      best = candidate.index;
    }
  }
  return best;
}

export function hexSwapWorthy(index: number, size: number): boolean {
  const q = index % size;
  const r = Math.floor(index / size);
  const mid = (size - 1) / 2;
  return Math.max(Math.abs(q - mid), Math.abs(r - mid)) <= 1;
}

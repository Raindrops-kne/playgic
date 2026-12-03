const ORTH: ReadonlyArray<readonly [number, number]> = [[-1, 0], [1, 0], [0, -1], [0, 1]];

export function hasamiStart(): number[] {
  const board = Array<number>(81).fill(0);
  for (let col = 0; col < 9; col += 1) {
    board[col] = 2;
    board[72 + col] = 1;
  }
  return board;
}

export function hasamiSlides(board: readonly number[], from: number): number[] {
  const targets: number[] = [];
  const row = Math.floor(from / 9);
  const col = from % 9;
  for (const [dr, dc] of ORTH) {
    let nextRow = row + dr;
    let nextCol = col + dc;
    while (nextRow >= 0 && nextCol >= 0 && nextRow < 9 && nextCol < 9 && board[nextRow * 9 + nextCol] === 0) {
      targets.push(nextRow * 9 + nextCol);
      nextRow += dr;
      nextCol += dc;
    }
  }
  return targets;
}

export function hasamiCaptures(board: readonly number[], to: number, seat: 1 | 2): number[] {
  const foe = seat === 1 ? 2 : 1;
  const taken: number[] = [];
  const row = Math.floor(to / 9);
  const col = to % 9;
  for (const [dr, dc] of ORTH) {
    const line: number[] = [];
    let nextRow = row + dr;
    let nextCol = col + dc;
    while (nextRow >= 0 && nextCol >= 0 && nextRow < 9 && nextCol < 9 && board[nextRow * 9 + nextCol] === foe) {
      line.push(nextRow * 9 + nextCol);
      nextRow += dr;
      nextCol += dc;
    }
    if (line.length && nextRow >= 0 && nextCol >= 0 && nextRow < 9 && nextCol < 9 && board[nextRow * 9 + nextCol] === seat) taken.push(...line);
  }
  return taken;
}

export function applyHasami(
  board: readonly number[],
  from: number,
  to: number,
  convert = false,
): { board: number[]; taken: number[] } {
  const next = board.slice();
  const seat = (next[from] ?? 1) as 1 | 2;
  next[to] = seat;
  next[from] = 0;
  const taken = hasamiCaptures(next, to, seat);
  if (!convert) {
    for (const index of taken) next[index] = 0;
    return { board: next, taken };
  }
  const converted = new Set<number>();
  let wave = taken;
  for (let round = 0; round < 3 && wave.length; round += 1) {
    for (const index of wave) {
      next[index] = seat;
      converted.add(index);
    }
    const more: number[] = [];
    for (const index of wave) {
      for (const extra of hasamiCaptures(next, index, seat)) {
        if (!converted.has(extra)) more.push(extra);
      }
    }
    wave = [...new Set(more)];
  }
  return { board: next, taken: [...converted] };
}

export function hasamiWon(captured: number, own: number, foe: number, threeOnly = false): boolean {
  if (threeOnly) return captured >= 3;
  return captured >= 5 || own - foe >= 3;
}

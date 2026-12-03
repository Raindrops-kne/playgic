const DIRS: ReadonlyArray<readonly [number, number]> = [
  [-1, 0], [1, 0], [0, -1], [0, 1], [-1, -1], [-1, 1], [1, -1], [1, 1],
];

export function alquerqueStart(): number[] {
  const board = Array<number>(25).fill(0);
  for (let index = 0; index < 25; index += 1) {
    const row = Math.floor(index / 5);
    const col = index % 5;
    if (row < 2 || (row === 2 && col < 2)) board[index] = 1;
    else if (row > 2 || (row === 2 && col > 2)) board[index] = 2;
  }
  return board;
}

function inside(row: number, col: number): boolean {
  return row >= 0 && col >= 0 && row < 5 && col < 5;
}

export interface AlqMove {
  from: number;
  path: number[];
  taken: number[];
}

function jumpsFrom(board: readonly number[], from: number, seat: 1 | 2, taken: number[]): AlqMove[] {
  const row = Math.floor(from / 5);
  const col = from % 5;
  const moves: AlqMove[] = [];
  for (const [dr, dc] of DIRS) {
    const overR = row + dr;
    const overC = col + dc;
    const landR = row + dr * 2;
    const landC = col + dc * 2;
    if (!inside(landR, landC)) continue;
    const over = overR * 5 + overC;
    const land = landR * 5 + landC;
    if (taken.includes(over) || board[over] === 0 || board[over] === seat || board[land] !== 0) continue;
    const nextTaken = [...taken, over];
    const next = board.slice();
    next[land] = seat;
    next[from] = 0;
    next[over] = 0;
    const rest = jumpsFrom(next, land, seat, nextTaken);
    moves.push({ from, path: [land], taken: nextTaken });
    for (const move of rest) moves.push({ from, path: [land, ...move.path], taken: move.taken });
  }
  return moves;
}

export function alqMoves(board: readonly number[], seat: 1 | 2, mustCapture = true): AlqMove[] {
  const jumps: AlqMove[] = [];
  const quiet: AlqMove[] = [];
  board.forEach((cell, from) => {
    if (cell !== seat) return;
    jumps.push(...jumpsFrom(board, from, seat, []));
    const row = Math.floor(from / 5);
    const col = from % 5;
    for (const [dr, dc] of DIRS) {
      const toR = row + dr;
      const toC = col + dc;
      if (!inside(toR, toC)) continue;
      const to = toR * 5 + toC;
      if (board[to] === 0) quiet.push({ from, path: [to], taken: [] });
    }
  });
  return mustCapture && jumps.length ? jumps : jumps.concat(quiet);
}

export function alqBloom(board: readonly number[], seat: 1 | 2): number[] {
  const hole = board.findIndex((cell) => cell === 0);
  if (hole < 0) return board.slice();
  const next = board.slice();
  next[hole] = seat;
  return next;
}

export function applyAlq(board: readonly number[], move: AlqMove): number[] {
  const next = board.slice();
  const seat = next[move.from] ?? 0;
  next[move.from] = 0;
  for (const index of move.taken) next[index] = 0;
  next[move.path[move.path.length - 1] ?? move.from] = seat;
  return next;
}

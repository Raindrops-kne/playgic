export const F_ROWS = 5;
export const F_COLS = 9;
const DIRS: ReadonlyArray<readonly [number, number]> = [
  [-1, 0], [1, 0], [0, -1], [0, 1], [-1, -1], [-1, 1], [1, -1], [1, 1],
];

export function fanoronaStart(): number[] {
  const board = Array<number>(F_ROWS * F_COLS).fill(0);
  for (let row = 0; row < F_ROWS; row += 1) {
    for (let col = 0; col < F_COLS; col += 1) {
      if (row < 2 || (row === 2 && col < 4)) board[row * F_COLS + col] = 1;
      else if (row > 2 || (row === 2 && col > 4)) board[row * F_COLS + col] = 2;
    }
  }
  return board;
}

function inside(row: number, col: number): boolean {
  return row >= 0 && col >= 0 && row < F_ROWS && col < F_COLS;
}

export function capturedLine(board: readonly number[], from: number, to: number, approach: boolean): number[] {
  const fromRow = Math.floor(from / F_COLS);
  const fromCol = from % F_COLS;
  const toRow = Math.floor(to / F_COLS);
  const toCol = to % F_COLS;
  const dr = Math.sign(toRow - fromRow);
  const dc = Math.sign(toCol - fromCol);
  const me = board[from] ?? 0;
  let row = approach ? toRow + dr : fromRow - dr;
  let col = approach ? toCol + dc : fromCol - dc;
  const taken: number[] = [];
  while (inside(row, col)) {
    const index = row * F_COLS + col;
    const cell = board[index] ?? 0;
    if (cell === 0 || cell === me) break;
    taken.push(index);
    row += approach ? dr : -dr;
    col += approach ? dc : -dc;
  }
  return taken;
}

export interface FanMove {
  from: number;
  to: number;
  approach: boolean;
  taken: number[];
}

export function fanMoves(
  board: readonly number[],
  seat: 1 | 2,
  onlyFrom: number | null = null,
  approachOnly = false,
): FanMove[] {
  const moves: FanMove[] = [];
  for (let index = 0; index < board.length; index += 1) {
    if (board[index] !== seat || (onlyFrom !== null && index !== onlyFrom)) continue;
    const row = Math.floor(index / F_COLS);
    const col = index % F_COLS;
    for (const [dr, dc] of DIRS) {
      const toRow = row + dr;
      const toCol = col + dc;
      if (!inside(toRow, toCol) || board[toRow * F_COLS + toCol] !== 0) continue;
      const to = toRow * F_COLS + toCol;
      const approach = capturedLine(board, index, to, true);
      const withdraw = approachOnly ? [] : capturedLine(board, index, to, false);
      if (approach.length) moves.push({ from: index, to, approach: true, taken: approach });
      if (withdraw.length) moves.push({ from: index, to, approach: false, taken: withdraw });
      if (!approach.length && !withdraw.length && onlyFrom === null) moves.push({ from: index, to, approach: false, taken: [] });
    }
  }
  return moves;
}

export function chainMoves(
  board: readonly number[],
  seat: 1 | 2,
  from: number,
  reverse: readonly [number, number],
  approachOnly = false,
): FanMove[] {
  return fanMoves(board, seat, from, approachOnly).filter((move) => {
    if (!move.taken.length) return false;
    const dr = Math.floor(move.to / F_COLS) - Math.floor(move.from / F_COLS);
    const dc = (move.to % F_COLS) - (move.from % F_COLS);
    return !(dr === -reverse[0] && dc === -reverse[1]);
  });
}

/** 取った列の先端の隣にいる相手も巻き込む。 */
export function withSplash(board: readonly number[], move: FanMove): FanMove {
  if (!move.taken.length) return move;
  const last = move.taken[move.taken.length - 1] ?? move.to;
  const me = board[move.from] ?? 0;
  const row = Math.floor(last / F_COLS);
  const col = last % F_COLS;
  const extra: number[] = [];
  for (const [dr, dc] of DIRS) {
    const nextRow = row + dr;
    const nextCol = col + dc;
    if (!inside(nextRow, nextCol)) continue;
    const index = nextRow * F_COLS + nextCol;
    const cell = board[index] ?? 0;
    if (cell === 0 || cell === me || move.taken.includes(index) || index === move.from || index === move.to) continue;
    extra.push(index);
  }
  return extra.length ? { ...move, taken: [...move.taken, ...extra] } : move;
}

export function applyFan(board: readonly number[], move: FanMove): number[] {
  const next = board.slice();
  next[move.to] = next[move.from] ?? 0;
  next[move.from] = 0;
  for (const index of move.taken) next[index] = 0;
  return next;
}

export function fanCount(board: readonly number[], seat: 1 | 2): number {
  return board.filter((cell) => cell === seat).length;
}

export const COLS = 7;
export const ROWS = 6;
const ORDER = [3, 2, 4, 1, 5, 0, 6];

export function dropRow(board: readonly number[], col: number): number | null {
  if (col < 0 || col >= COLS) return null;
  for (let row = ROWS - 1; row >= 0; row -= 1) if (board[row * COLS + col] === 0) return row;
  return null;
}

export function legalColumns(board: readonly number[]): number[] {
  return ORDER.filter((col) => dropRow(board, col) !== null);
}

export function dropDisc(board: readonly number[], col: number, player: number): { board: number[]; row: number } | null {
  const row = dropRow(board, col);
  if (row === null) return null;
  const next = board.slice();
  next[row * COLS + col] = player;
  return { board: next, row };
}

export function connectLine(board: readonly number[], row: number, col: number, need = 4): Array<[number, number]> | null {
  const player = board[row * COLS + col];
  if (!player) return null;
  const dirs: Array<[number, number]> = [[1, 0], [0, 1], [1, 1], [1, -1]];
  for (const [dr, dc] of dirs) {
    const cells: Array<[number, number]> = [[row, col]];
    for (const sign of [-1, 1]) {
      let r = row + dr * sign;
      let c = col + dc * sign;
      while (r >= 0 && c >= 0 && r < ROWS && c < COLS && board[r * COLS + c] === player) {
        cells.push([r, c]);
        r += dr * sign;
        c += dc * sign;
      }
    }
    if (cells.length >= need) return cells;
  }
  return null;
}

function windowScore(board: readonly number[], player: number): number {
  const opp = player === 1 ? 2 : 1;
  let score = 0;
  const cell = (row: number, col: number) => board[row * COLS + col] ?? 0;
  const scoreWindow = (values: number[]) => {
    const mine = values.filter((value) => value === player).length;
    const theirs = values.filter((value) => value === opp).length;
    const empty = values.filter((value) => value === 0).length;
    if (mine === 4) score += 100000;
    else if (mine === 3 && empty === 1) score += 120;
    else if (mine === 2 && empty === 2) score += 12;
    if (theirs === 3 && empty === 1) score -= 140;
    if (theirs === 4) score -= 100000;
  };
  for (let row = 0; row < ROWS; row += 1) {
    for (let col = 0; col < COLS; col += 1) {
      if (col + 3 < COLS) scoreWindow([cell(row, col), cell(row, col + 1), cell(row, col + 2), cell(row, col + 3)]);
      if (row + 3 < ROWS) scoreWindow([cell(row, col), cell(row + 1, col), cell(row + 2, col), cell(row + 3, col)]);
      if (col + 3 < COLS && row + 3 < ROWS) scoreWindow([cell(row, col), cell(row + 1, col + 1), cell(row + 2, col + 2), cell(row + 3, col + 3)]);
      if (col - 3 >= 0 && row + 3 < ROWS) scoreWindow([cell(row, col), cell(row + 1, col - 1), cell(row + 2, col - 2), cell(row + 3, col - 3)]);
    }
  }
  for (let row = 0; row < ROWS; row += 1) if (cell(row, 3) === player) score += 8;
  return score;
}

function search(board: readonly number[], depth: number, alpha: number, beta: number, me: number, turn: number, need = 4): number {
  const moves = legalColumns(board);
  if (moves.length === 0) return 0;
  const opp = turn === 1 ? 2 : 1;
  for (const col of moves) {
    const row = dropRow(board, col);
    if (row === null) continue;
    const trial = board.slice();
    trial[row * COLS + col] = turn;
    if (connectLine(trial, row, col, need)) return turn === me ? 100000 + depth : -100000 - depth;
  }
  if (depth === 0) return windowScore(board, me);
  let a = alpha;
  let b = beta;
  if (turn === me) {
    let value = -Infinity;
    for (const col of moves) {
      const next = dropDisc(board, col, turn);
      if (!next) continue;
      value = Math.max(value, search(next.board, depth - 1, a, b, me, opp, need));
      a = Math.max(a, value);
      if (a >= b) break;
    }
    return value;
  }
  let value = Infinity;
  for (const col of moves) {
    const next = dropDisc(board, col, turn);
    if (!next) continue;
    value = Math.min(value, search(next.board, depth - 1, a, b, me, opp, need));
    b = Math.min(b, value);
    if (a >= b) break;
  }
  return value;
}

export function aiConnect(board: readonly number[], player: number, need = 4): number {
  const moves = legalColumns(board);
  let best = moves[0] ?? 3;
  let bestScore = -Infinity;
  for (const col of moves) {
    const next = dropDisc(board, col, player);
    if (!next) continue;
    if (connectLine(next.board, next.row, col, need)) return col;
  }
  for (const col of moves) {
    const next = dropDisc(board, col, player);
    if (!next) continue;
    const score = search(next.board, 3, -Infinity, Infinity, player, player === 1 ? 2 : 1, need);
    if (score > bestScore) {
      bestScore = score;
      best = col;
    }
  }
  return best;
}

const DIRS = [-8, -7, 1, 9, 8, 7, -1, -9];

export function initialReversi(): number[] {
  const board = Array<number>(64).fill(0);
  board[27] = 2;
  board[28] = 1;
  board[35] = 1;
  board[36] = 2;
  return board;
}

function onBoard(index: number, dir: number): boolean {
  const row = Math.floor(index / 8);
  const col = index % 8;
  const next = index + dir;
  if (next < 0 || next > 63) return false;
  const nrow = Math.floor(next / 8);
  const ncol = next % 8;
  return Math.abs(nrow - row) <= 1 && Math.abs(ncol - col) <= 1;
}

export function flips(board: readonly number[], index: number, player: number): number[] {
  if (board[index] !== 0) return [];
  const opponent = player === 1 ? 2 : 1;
  const gained: number[] = [];
  for (const dir of DIRS) {
    const line: number[] = [];
    let cursor = index;
    while (onBoard(cursor, dir)) {
      cursor += dir;
      if (board[cursor] === opponent) line.push(cursor);
      else {
        if (board[cursor] === player && line.length > 0) gained.push(...line);
        break;
      }
    }
  }
  return gained;
}

export function legalReversi(board: readonly number[], player: number): number[] {
  const moves: number[] = [];
  for (let index = 0; index < 64; index += 1) if (flips(board, index, player).length > 0) moves.push(index);
  return moves;
}

export function playReversi(board: readonly number[], index: number, player: number, festival = false): number[] | null {
  const gained = flips(board, index, player);
  if (gained.length === 0) return null;
  const next = board.slice();
  next[index] = player;
  for (const flip of gained) next[flip] = player;
  if (!festival) return next;
  const opponent = player === 1 ? 2 : 1;
  for (const cell of [index, ...gained]) {
    for (const dir of [-8, -1, 1, 8]) {
      if (!onBoard(cell, dir)) continue;
      const near = cell + dir;
      if (next[near] !== opponent) continue;
      next[near] = player;
      return next;
    }
  }
  return next;
}

export function discCount(board: readonly number[], player: number): number {
  return board.filter((cell) => cell === player).length;
}

const WEIGHTS = [
  120, -20, 20, 5, 5, 20, -20, 120,
  -20, -40, -5, -5, -5, -5, -40, -20,
  20, -5, 15, 3, 3, 15, -5, 20,
  5, -5, 3, 3, 3, 3, -5, 5,
  5, -5, 3, 3, 3, 3, -5, 5,
  20, -5, 15, 3, 3, 15, -5, 20,
  -20, -40, -5, -5, -5, -5, -40, -20,
  120, -20, 20, 5, 5, 20, -20, 120,
];

function evaluate(board: readonly number[], me: number): number {
  const opp = me === 1 ? 2 : 1;
  const empties = board.filter((cell) => cell === 0).length;
  if (empties === 0 || (legalReversi(board, 1).length === 0 && legalReversi(board, 2).length === 0)) {
    return (discCount(board, me) - discCount(board, opp)) * 100;
  }
  let score = 0;
  board.forEach((cell, index) => {
    if (cell === me) score += WEIGHTS[index] ?? 0;
    else if (cell === opp) score -= WEIGHTS[index] ?? 0;
  });
  score += (legalReversi(board, me).length - legalReversi(board, opp).length) * 8;
  return score;
}

function search(board: readonly number[], depth: number, alpha: number, beta: number, me: number, turn: number, festival = false): number {
  const moves = legalReversi(board, turn);
  const opp = turn === 1 ? 2 : 1;
  if (depth === 0 || (moves.length === 0 && legalReversi(board, opp).length === 0)) return evaluate(board, me);
  if (moves.length === 0) return search(board, depth - 1, alpha, beta, me, opp, festival);
  const maximizing = turn === me;
  let value = maximizing ? -Infinity : Infinity;
  let a = alpha;
  let b = beta;
  const ordered = moves.slice().sort((left, right) => (WEIGHTS[right] ?? 0) - (WEIGHTS[left] ?? 0));
  for (const move of ordered) {
    const next = playReversi(board, move, turn, festival);
    if (!next) continue;
    const score = search(next, depth - 1, a, b, me, opp, festival);
    if (maximizing) {
      value = Math.max(value, score);
      a = Math.max(a, value);
    } else {
      value = Math.min(value, score);
      b = Math.min(b, value);
    }
    if (a >= b) break;
  }
  return value;
}

export function aiReversi(board: readonly number[], player: number, festival = false): number {
  const moves = legalReversi(board, player);
  const empties = board.filter((cell) => cell === 0).length;
  const depth = empties < 12 ? 5 : 3;
  let best = moves[0] ?? 0;
  let bestScore = -Infinity;
  for (const move of moves) {
    const next = playReversi(board, move, player, festival);
    if (!next) continue;
    const score = search(next, depth - 1, -Infinity, Infinity, player, player === 1 ? 2 : 1, festival);
    if (score > bestScore) {
      bestScore = score;
      best = move;
    }
  }
  return best;
}

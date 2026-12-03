export const H_SIZE = 9;
export const H_THRONE = 40;
export const H_CORNERS = new Set([0, 8, 72, 80]);
const ORTH: ReadonlyArray<readonly [number, number]> = [[-1, 0], [1, 0], [0, -1], [0, 1]];

export function hnefataflStart(): number[] {
  const board = Array<number>(81).fill(0);
  const attackers = [3, 4, 5, 13, 75, 76, 77, 67, 27, 36, 45, 37, 35, 44, 53, 43];
  for (const index of attackers) board[index] = 1;
  board[H_THRONE] = 3;
  for (const index of [31, 49, 39, 41, 22, 58, 38, 42]) board[index] = 2;
  return board;
}

function rowOf(index: number): number {
  return Math.floor(index / H_SIZE);
}

function colOf(index: number): number {
  return index % H_SIZE;
}

export function hSlides(board: readonly number[], from: number): number[] {
  const piece = board[from] ?? 0;
  const targets: number[] = [];
  for (const [dr, dc] of ORTH) {
    let row = rowOf(from) + dr;
    let col = colOf(from) + dc;
    while (row >= 0 && col >= 0 && row < H_SIZE && col < H_SIZE) {
      const index = row * H_SIZE + col;
      if (board[index] !== 0) break;
      const reserved = H_CORNERS.has(index) || index === H_THRONE;
      if (reserved && piece !== 3) break;
      targets.push(index);
      if (H_CORNERS.has(index)) break;
      row += dr;
      col += dc;
    }
  }
  return targets;
}

function sideOf(piece: number): 1 | 2 | 0 {
  if (piece === 1) return 1;
  if (piece === 2 || piece === 3) return 2;
  return 0;
}

function closesKing(board: readonly number[], index: number | null): boolean {
  if (index === null) return true;
  if (board[index] === 1) return true;
  if ((H_CORNERS.has(index) || index === H_THRONE) && board[index] === 0) return true;
  return false;
}

function neighbor(index: number, dr: number, dc: number): number | null {
  const row = rowOf(index) + dr;
  const col = colOf(index) + dc;
  if (row < 0 || col < 0 || row >= H_SIZE || col >= H_SIZE) return null;
  return row * H_SIZE + col;
}

export function kingCaught(board: readonly number[], king: number): boolean {
  return ORTH.every(([dr, dc]) => closesKing(board, neighbor(king, dr, dc)));
}

function onRim(index: number): boolean {
  const row = rowOf(index);
  const col = colOf(index);
  return row === 0 || col === 0 || row === H_SIZE - 1 || col === H_SIZE - 1;
}

function shoveAttackers(board: number[], king: number): void {
  for (const [dr, dc] of ORTH) {
    const adjacent = neighbor(king, dr, dc);
    if (adjacent === null || board[adjacent] !== 1) continue;
    const far = neighbor(adjacent, dr, dc);
    if (far === null) {
      board[adjacent] = 0;
      continue;
    }
    if (board[far] !== 0 || H_CORNERS.has(far) || far === H_THRONE) continue;
    board[far] = 1;
    board[adjacent] = 0;
  }
}

export function applyHnef(
  board: readonly number[],
  from: number,
  to: number,
  edgeEscape = false,
  pulse = false,
): { board: number[]; winner: 0 | 1 | 2 } {
  const next = board.slice();
  const piece = next[from] ?? 0;
  next[to] = piece;
  next[from] = 0;
  if (pulse && piece === 3) shoveAttackers(next, to);
  if (piece === 3 && (edgeEscape ? onRim(to) : H_CORNERS.has(to))) return { board: next, winner: 2 };
  if (piece === 3 && kingCaught(next, to)) return { board: next, winner: 1 };
  const me = sideOf(piece);
  for (const [dr, dc] of ORTH) {
    const adjacent = neighbor(to, dr, dc);
    const far = adjacent === null ? null : neighbor(adjacent, dr, dc);
    if (adjacent === null) continue;
    const victim = next[adjacent] ?? 0;
    if (victim === 0 || victim === 3 || sideOf(victim) === me || sideOf(victim) === 0) continue;
    const farPiece = far === null ? 0 : next[far] ?? 0;
    const farHostile = far !== null && (sideOf(farPiece) === me || ((H_CORNERS.has(far) || far === H_THRONE) && farPiece === 0));
    if (farHostile) next[adjacent] = 0;
  }
  const king = next.indexOf(3);
  if (king >= 0 && kingCaught(next, king)) return { board: next, winner: 1 };
  return { board: next, winner: 0 };
}

export function hMoves(board: readonly number[], seat: 1 | 2): Array<{ from: number; to: number }> {
  const moves: Array<{ from: number; to: number }> = [];
  board.forEach((piece, from) => {
    const side = sideOf(piece);
    if (side !== seat) return;
    for (const to of hSlides(board, from)) moves.push({ from, to });
  });
  return moves;
}

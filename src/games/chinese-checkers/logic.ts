export const DIRS: ReadonlyArray<readonly [number, number]> = [
  [1, 0],
  [-1, 0],
  [0, 1],
  [0, -1],
  [1, -1],
  [-1, 1],
];

export function keyOf(q: number, r: number): string {
  return `${q},${r}`;
}

export function parseKey(key: string): [number, number] {
  const [q, r] = key.split(',').map(Number);
  return [q ?? 0, r ?? 0];
}

export function inBoard(q: number, r: number): boolean {
  const s = -q - r;
  if (Math.max(Math.abs(q), Math.abs(r), Math.abs(s)) <= 4) return true;
  const coords = [q, r, s];
  for (let index = 0; index < 3; index += 1) {
    const head = coords[index] ?? 0;
    const a = coords[(index + 1) % 3] ?? 0;
    const b = coords[(index + 2) % 3] ?? 0;
    if (head > 4 && head <= 8 && a < 0 && b < 0 && a >= -4 && b >= -4) return true;
    if (head < -4 && head >= -8 && a > 0 && b > 0 && a <= 4 && b <= 4) return true;
  }
  return false;
}

export function boardCells(): string[] {
  const cells: string[] = [];
  for (let q = -8; q <= 8; q += 1) {
    for (let r = -8; r <= 8; r += 1) if (inBoard(q, r)) cells.push(keyOf(q, r));
  }
  return cells;
}

export function tipCells(sign: 1 | -1): string[] {
  return boardCells().filter((cell) => {
    const [q] = parseKey(cell);
    return sign === 1 ? q > 4 : q < -4;
  });
}

export function hexDistance(a: string, b: string): number {
  const [aq, ar] = parseKey(a);
  const [bq, br] = parseKey(b);
  const dq = aq - bq;
  const dr = ar - br;
  return Math.max(Math.abs(dq), Math.abs(dr), Math.abs(dq + dr));
}

const GOAL_CORNER = ['-8,4', '8,-4'];

export interface StarMove {
  from: string;
  to: string;
  hop: boolean;
}

export function pieceMoves(from: string, occupied: ReadonlySet<string>, board: ReadonlySet<string>): StarMove[] {
  const [q, r] = parseKey(from);
  const moves: StarMove[] = [];
  for (const [dq, dr] of DIRS) {
    const land = keyOf(q + dq, r + dr);
    if (board.has(land) && !occupied.has(land)) moves.push({ from, to: land, hop: false });
  }
  const seen = new Set<string>([from]);
  const stack: Array<[number, number]> = [[q, r]];
  while (stack.length > 0) {
    const current = stack.pop();
    if (!current) break;
    const [cq, cr] = current;
    for (const [dq, dr] of DIRS) {
      const mid = keyOf(cq + dq, cr + dr);
      const land = keyOf(cq + dq * 2, cr + dr * 2);
      if (!board.has(mid) || !board.has(land) || !occupied.has(mid) || occupied.has(land) || seen.has(land)) continue;
      seen.add(land);
      moves.push({ from, to: land, hop: true });
      stack.push([cq + dq * 2, cr + dr * 2]);
    }
  }
  return moves;
}

export function allMoves(pieces: readonly string[], occupied: ReadonlySet<string>, board: ReadonlySet<string>): StarMove[] {
  return pieces.flatMap((from) => pieceMoves(from, occupied, board));
}

export function inGoal(cell: string, player: 0 | 1): boolean {
  const [q] = parseKey(cell);
  return player === 0 ? q < -4 : q > 4;
}

export function won(pieces: readonly string[], player: 0 | 1, need = 10): boolean {
  return pieces.filter((cell) => inGoal(cell, player)).length >= need;
}

function crowding(pieces: readonly string[], player: 0 | 1): number {
  const corner = GOAL_CORNER[player] ?? '-8,4';
  const distances = pieces.map((cell) => hexDistance(cell, corner));
  return Math.max(...distances) * 100 + distances.reduce((total, value) => total + value, 0);
}

export function aiStarMove(own: readonly string[], enemy: readonly string[], board: ReadonlySet<string>, player: 0 | 1): StarMove | null {
  const occupied = new Set([...own, ...enemy]);
  const moves = allMoves(own, occupied, board);
  if (moves.length === 0) return null;
  let best = moves[0] ?? null;
  let bestScore = Infinity;
  for (const move of moves) {
    const next = own.map((cell) => (cell === move.from ? move.to : cell));
    const score = crowding(next, player) + (move.hop ? -0.2 : 0);
    if (score < bestScore) {
      bestScore = score;
      best = move;
    }
  }
  return best;
}

export function pixel(q: number, r: number, size: number): [number, number] {
  return [size * Math.sqrt(3) * (q + r / 2), size * 1.5 * r];
}

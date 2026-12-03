export function connects(values: ReadonlyArray<number | null>, cols: number, a: number, b: number): boolean {
  if (a === b || a < 0 || b < 0 || a >= values.length || b >= values.length) return false;
  if (lineOfSight(values, cols, a, b)) return true;
  const [low, high] = a < b ? [a, b] : [b, a];
  for (let index = low + 1; index < high; index += 1) {
    if (values[index] !== null) return false;
  }
  return true;
}

function lineOfSight(values: ReadonlyArray<number | null>, cols: number, a: number, b: number): boolean {
  const ar = Math.floor(a / cols);
  const ac = a % cols;
  const br = Math.floor(b / cols);
  const bc = b % cols;
  const dr = br - ar;
  const dc = bc - ac;
  const steps = Math.max(Math.abs(dr), Math.abs(dc));
  if (steps === 0) return false;
  if (steps === 1) return true;
  if (!(dr === 0 || dc === 0 || Math.abs(dr) === Math.abs(dc))) return false;
  const sr = Math.sign(dr);
  const sc = Math.sign(dc);
  for (let step = 1; step < steps; step += 1) {
    const index = (ar + sr * step) * cols + (ac + sc * step);
    if (values[index] !== null) return false;
  }
  return true;
}

export function isPair(
  values: ReadonlyArray<number | null>,
  cols: number,
  a: number,
  b: number,
  sameOnly = false,
): boolean {
  const left = values[a];
  const right = values[b];
  if (left === null || right === null || left === undefined || right === undefined) return false;
  const matched = sameOnly ? left === right : left === right || left + right === 10;
  if (!matched) return false;
  return connects(values, cols, a, b);
}

export function firstPair(values: ReadonlyArray<number | null>, cols: number, sameOnly = false): [number, number] | null {
  const filled: number[] = [];
  values.forEach((value, index) => {
    if (value !== null) filled.push(index);
  });
  for (let i = 0; i < filled.length; i += 1) {
    for (let j = i + 1; j < filled.length; j += 1) {
      const a = filled[i];
      const b = filled[j];
      if (a !== undefined && b !== undefined && isPair(values, cols, a, b, sameOnly)) return [a, b];
    }
  }
  return null;
}

export function appendRemaining(values: ReadonlyArray<number | null>, cols: number): Array<number | null> {
  const rest = values.filter((value): value is number => value !== null);
  if (rest.length === 0) return [...values];
  const next = [...values];
  while (next.length % cols !== 0) next.push(null);
  next.push(...rest);
  while (next.length % cols !== 0) next.push(null);
  return next;
}

export function cleared(values: ReadonlyArray<number | null>): boolean {
  return values.length > 0 && values.every((value) => value === null);
}

const BURST: ReadonlyArray<readonly [number, number]> = [
  [-1, 0],
  [1, 0],
  [0, -1],
  [0, 1],
];

/** 消したペアの上下左右で、同じ数字を巻き込む。 */
export function burstCells(values: ReadonlyArray<number | null>, cols: number, a: number, b: number): number[] {
  const left = values[a];
  const right = values[b];
  if (left === null || right === null || left === undefined || right === undefined) return [];
  const extra: number[] = [];
  for (const seed of [a, b]) {
    const row = Math.floor(seed / cols);
    const col = seed % cols;
    for (const [dr, dc] of BURST) {
      const nextRow = row + dr;
      const nextCol = col + dc;
      if (nextRow < 0 || nextCol < 0 || nextCol >= cols) continue;
      const index = nextRow * cols + nextCol;
      if (index === a || index === b || index >= values.length) continue;
      const value = values[index];
      if (value !== null && value !== undefined && (value === left || value === right)) extra.push(index);
    }
  }
  return [...new Set(extra)];
}

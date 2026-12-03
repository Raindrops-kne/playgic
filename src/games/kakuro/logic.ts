export type KakuroCell =
  | { kind: 'black' }
  | { kind: 'clue'; down?: number; right?: number }
  | { kind: 'white' };

export interface KakuroPuzzle {
  name: string;
  size: number;
  cells: KakuroCell[];
}

function parseRow(tokens: string[]): KakuroCell[] {
  return tokens.map((token) => {
    if (token === '#' || token === '.') return token === '#' ? { kind: 'black' } : { kind: 'white' };
    const down = /d(\d+)/.exec(token)?.[1];
    const right = /r(\d+)/.exec(token)?.[1];
    return { kind: 'clue', down: down ? Number(down) : undefined, right: right ? Number(right) : undefined };
  });
}

export function kakuroPuzzle(name: string, rows: string[]): KakuroPuzzle {
  const cells = rows.flatMap((row) => parseRow(row.split(' ')));
  return { name, size: rows.length, cells };
}

export const KAKURO: KakuroPuzzle[] = [
  kakuroPuzzle('初級', ['# d3 d16 # #', 'r4 . . d8 #', 'r17 . . . #', '# r6 . . #', '# # # # #']),
  kakuroPuzzle('中級', [
    '# d3 d16 # # d3 d4',
    'r4 . . d8 r3 . .',
    'r17 . . . r4 . .',
    '# r6 . . # # #',
    '# # # # # # #',
    '# # # # # # #',
    '# # # # # # #',
  ]),
];

export interface KakuroRun {
  sum: number;
  cells: number[];
}

export function kakuroRuns(puzzle: KakuroPuzzle): KakuroRun[] {
  const runs: KakuroRun[] = [];
  const { size, cells } = puzzle;
  cells.forEach((cell, index) => {
    if (cell.kind !== 'clue') return;
    const row = Math.floor(index / size);
    const col = index % size;
    if (cell.right) {
      const group: number[] = [];
      for (let next = col + 1; next < size && cells[row * size + next]?.kind === 'white'; next += 1) group.push(row * size + next);
      if (group.length) runs.push({ sum: cell.right, cells: group });
    }
    if (cell.down) {
      const group: number[] = [];
      for (let next = row + 1; next < size && cells[next * size + col]?.kind === 'white'; next += 1) group.push(next * size + col);
      if (group.length) runs.push({ sum: cell.down, cells: group });
    }
  });
  return runs;
}

export function kakuroConflicts(puzzle: KakuroPuzzle, values: readonly number[]): number[] {
  const bad = new Set<number>();
  for (const run of kakuroRuns(puzzle)) {
    const digits = run.cells.map((index) => values[index] ?? 0).filter((digit) => digit > 0);
    const seen = new Map<number, number[]>();
    run.cells.forEach((index) => {
      const digit = values[index] ?? 0;
      if (!digit) return;
      seen.set(digit, [...(seen.get(digit) ?? []), index]);
    });
    for (const indexes of seen.values()) if (indexes.length > 1) indexes.forEach((index) => bad.add(index));
    const filled = digits.length === run.cells.length;
    const sum = digits.reduce((total, digit) => total + digit, 0);
    if ((filled && sum !== run.sum) || sum > run.sum) run.cells.forEach((index) => bad.add(index));
  }
  return [...bad];
}

export function festivalFill(puzzle: KakuroPuzzle, values: readonly number[]): number[] {
  const next = values.slice();
  const runs = kakuroRuns(puzzle);
  for (let guard = 0; guard < 12; guard += 1) {
    let changed = false;
    for (const run of runs) {
      const digits = run.cells.map((index) => next[index] ?? 0);
      if (digits.some((digit) => digit === 0)) continue;
      if (kakuroConflicts(puzzle, next).some((index) => run.cells.includes(index))) continue;
      for (const cell of run.cells) {
        const cross = runs.find((other) => other !== run && other.cells.includes(cell) && other.cells.some((index) => (next[index] ?? 0) === 0));
        if (!cross) continue;
        const empties = cross.cells.filter((index) => (next[index] ?? 0) === 0);
        if (empties.length !== 1) continue;
        const used = cross.cells.map((index) => next[index] ?? 0).filter((digit) => digit > 0);
        const remain = cross.sum - used.reduce((total, digit) => total + digit, 0);
        const hole = empties[0];
        if (hole === undefined || remain < 1 || remain > 9 || used.includes(remain)) continue;
        next[hole] = remain;
        changed = true;
      }
    }
    if (!changed) break;
  }
  return next;
}

export function kakuroSolved(puzzle: KakuroPuzzle, values: readonly number[]): boolean {
  const whites = puzzle.cells.flatMap((cell, index) => (cell.kind === 'white' ? [index] : []));
  return whites.every((index) => (values[index] ?? 0) > 0) && kakuroConflicts(puzzle, values).length === 0;
}

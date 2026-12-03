export interface Nonogram {
  id: string;
  title: string;
  rows: string[];
}

export const NONOGRAMS: readonly Nonogram[] = [
  { id: 'cross', title: '十字', rows: ['.#.#.', '.#.#.', '#####', '.#.#.', '.#.#.'] },
  { id: 'box', title: '窓', rows: ['#####', '#...#', '#.#.#', '#...#', '#####'] },
  { id: 'steps', title: '階段', rows: ['#....', '##...', '###..', '####.', '#####'] },
  {
    id: 'house',
    title: '家',
    rows: [
      '....##....',
      '...####...',
      '..######..',
      '.########.',
      '##########',
      '##..##..##',
      '##..##..##',
      '##..##..##',
      '##......##',
      '##########',
    ],
  },
  {
    id: 'fish',
    title: '魚',
    rows: [
      '..........',
      '..######..',
      '.##....##.',
      '##.#..#.##',
      '##########',
      '.########.',
      '..##..##..',
      '...####...',
      '....##....',
      '....##....',
    ],
  },
];

export function patternOf(puzzle: Nonogram): boolean[] {
  return puzzle.rows.join('').split('').map((cell) => cell === '#');
}

export function lineClues(bits: readonly boolean[]): number[] {
  const clues: number[] = [];
  let run = 0;
  for (const bit of bits) {
    if (bit) run += 1;
    else if (run > 0) {
      clues.push(run);
      run = 0;
    }
  }
  if (run > 0) clues.push(run);
  return clues.length > 0 ? clues : [0];
}

export function rowClues(puzzle: Nonogram): number[][] {
  const size = puzzle.rows.length;
  const bits = patternOf(puzzle);
  return puzzle.rows.map((_, row) => lineClues(bits.slice(row * size, row * size + size)));
}

export function columnClues(puzzle: Nonogram): number[][] {
  const size = puzzle.rows.length;
  const width = puzzle.rows[0]?.length ?? size;
  const bits = patternOf(puzzle);
  return Array.from({ length: width }, (_, col) => lineClues(Array.from({ length: size }, (__, row) => bits[row * width + col] === true)));
}

export function festivalMirror(marks: readonly ('empty' | 'fill' | 'cross')[], puzzle: Nonogram): ('empty' | 'fill' | 'cross')[] {
  const next = marks.slice();
  const width = puzzle.rows[0]?.length ?? 0;
  const height = puzzle.rows.length;
  const target = patternOf(puzzle);
  const sameLine = (from: number, to: number, across: boolean) => {
    for (let step = 0; step < (across ? height : width); step += 1) {
      const left = across ? step * width + from : from * width + step;
      const right = across ? step * width + to : to * width + step;
      if (target[left] !== target[right]) return false;
    }
    return true;
  };
  const paintLine = (from: number, to: number, across: boolean) => {
    for (let step = 0; step < (across ? height : width); step += 1) {
      const source = across ? step * width + from : from * width + step;
      const dest = across ? step * width + to : to * width + step;
      next[dest] = target[source] ? 'fill' : 'cross';
    }
  };
  const lineDone = (index: number, across: boolean) => {
    const span = across ? height : width;
    for (let step = 0; step < span; step += 1) {
      const cell = across ? step * width + index : index * width + step;
      if ((next[cell] === 'fill') !== (target[cell] === true)) return false;
    }
    return true;
  };
  for (let row = 0; row < height; row += 1) {
    if (!lineDone(row, false)) continue;
    for (const other of [row - 1, row + 1]) {
      if (other < 0 || other >= height || !sameLine(row, other, false)) continue;
      paintLine(row, other, false);
    }
  }
  for (let col = 0; col < width; col += 1) {
    if (!lineDone(col, true)) continue;
    for (const other of [col - 1, col + 1]) {
      if (other < 0 || other >= width || !sameLine(col, other, true)) continue;
      paintLine(col, other, true);
    }
  }
  return next;
}

export function matchesPattern(filled: readonly boolean[], puzzle: Nonogram): boolean {
  const target = patternOf(puzzle);
  return target.every((bit, index) => bit === (filled[index] === true));
}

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

export function matchesPattern(filled: readonly boolean[], puzzle: Nonogram): boolean {
  const target = patternOf(puzzle);
  return target.every((bit, index) => bit === (filled[index] === true));
}

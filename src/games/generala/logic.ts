export const G_CATS = ['ones', 'twos', 'threes', 'fours', 'fives', 'sixes', 'straight', 'full', 'poker', 'generala'] as const;
export type GCat = (typeof G_CATS)[number];
export type GSheet = Partial<Record<GCat, number>>;

export const G_LABEL: Record<GCat, string> = {
  ones: '1の目',
  twos: '2の目',
  threes: '3の目',
  fours: '4の目',
  fives: '5の目',
  sixes: '6の目',
  straight: 'ストレート',
  full: 'フルハウス',
  poker: 'ポーカー',
  generala: 'ジェネララ',
};

const FACE: Partial<Record<GCat, number>> = { ones: 1, twos: 2, threes: 3, fours: 4, fives: 5, sixes: 6 };

function counts(dice: number[]): number[] {
  const tally = [0, 0, 0, 0, 0, 0, 0];
  for (const die of dice) tally[die] = (tally[die] ?? 0) + 1;
  return tally;
}

export function isGenerala(dice: number[]): boolean {
  return dice.length === 5 && dice.every((die) => die === dice[0]);
}

export function generalaRaw(category: GCat, dice: number[]): number {
  const face = FACE[category];
  const tally = counts(dice);
  if (face) return dice.filter((die) => die === face).reduce((total, die) => total + die, 0);
  const uniq = [...new Set(dice)].sort((left, right) => left - right);
  if (category === 'straight') {
    const key = uniq.join('');
    return key === '12345' || key === '23456' ? 20 : 0;
  }
  if (category === 'full') return tally.includes(3) && tally.includes(2) ? 30 : 0;
  if (category === 'poker') return tally.some((count) => count >= 4) ? 40 : 0;
  if (category === 'generala') return isGenerala(dice) ? 50 : 0;
  return 0;
}

export function generalaAward(category: GCat, dice: number[], rollsUsed: number, festival = false): number {
  const raw = generalaRaw(category, dice);
  if (raw <= 0) return 0;
  const scored = rollsUsed === 1 && (category === 'straight' || category === 'full' || category === 'poker') ? raw + 5 : raw;
  return festival && category !== 'generala' ? scored * 2 : scored;
}

export function instantGenerala(dice: number[], rollsUsed: number): boolean {
  return rollsUsed === 1 && isGenerala(dice);
}

export function doubleGenerala(sheet: GSheet, dice: number[]): boolean {
  return sheet.generala === 50 && isGenerala(dice);
}

export function generalaTotal(sheet: GSheet): number {
  return G_CATS.reduce((total, category) => total + (sheet[category] ?? 0), 0);
}

export function generalaOpen(sheet: GSheet): GCat[] {
  return G_CATS.filter((category) => sheet[category] === undefined);
}

export function aiGeneralaHolds(dice: number[]): boolean[] {
  if (isGenerala(dice) || generalaRaw('full', dice) > 0 || generalaRaw('straight', dice) > 0) return dice.map(() => true);
  const tally = counts(dice);
  for (let face = 6; face >= 1; face -= 1) if ((tally[face] ?? 0) >= 3) return dice.map((die) => die === face);
  for (let face = 6; face >= 1; face -= 1) if ((tally[face] ?? 0) === 2) return dice.map((die) => die === face);
  const high = Math.max(...dice);
  let kept = false;
  return dice.map((die) => {
    if (!kept && die === high) {
      kept = true;
      return true;
    }
    return false;
  });
}

export function aiGeneralaCategory(dice: number[], sheet: GSheet, rollsUsed: number): GCat {
  const open = generalaOpen(sheet);
  const scored = open
    .map((category) => ({ category, score: generalaAward(category, dice, rollsUsed) }))
    .filter((item) => item.score > 0)
    .sort((left, right) => right.score - left.score);
  if (scored[0]) return scored[0].category;
  const scratch: GCat[] = ['ones', 'twos', 'threes', 'fours', 'fives', 'sixes', 'straight', 'full', 'poker', 'generala'];
  for (const category of scratch) if (open.includes(category)) return category;
  return open[0] ?? 'ones';
}

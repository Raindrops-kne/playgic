export const UPPER = ['ones', 'twos', 'threes', 'fours', 'fives', 'sixes'] as const;
export const LOWER = ['three', 'four', 'full', 'small', 'large', 'yahtzee', 'chance'] as const;
export const CATEGORIES = [...UPPER, ...LOWER] as const;
export type YCat = (typeof CATEGORIES)[number];
export type YSheet = Partial<Record<YCat, number>>;

export const Y_LABEL: Record<YCat, string> = {
  ones: '1の目',
  twos: '2の目',
  threes: '3の目',
  fours: '4の目',
  fives: '5の目',
  sixes: '6の目',
  three: 'スリーカード',
  four: 'フォーカード',
  full: 'フルハウス',
  small: 'Sストレート',
  large: 'Lストレート',
  yahtzee: 'ヤッツィー',
  chance: 'チャンス',
};

const FACE: Record<string, number> = { ones: 1, twos: 2, threes: 3, fours: 4, fives: 5, sixes: 6 };

export function counts(dice: number[]): number[] {
  const tally = [0, 0, 0, 0, 0, 0, 0];
  for (const die of dice) if (die >= 1 && die <= 6) tally[die] += 1;
  return tally;
}

function sum(dice: number[]): number {
  return dice.reduce((total, die) => total + die, 0);
}

function run(dice: number[]): number {
  const uniq = [...new Set(dice)].sort((left, right) => left - right);
  let best = 1;
  let current = 1;
  for (let index = 1; index < uniq.length; index += 1) {
    current = uniq[index] === uniq[index - 1] + 1 ? current + 1 : 1;
    best = Math.max(best, current);
  }
  return uniq.length === 0 ? 0 : best;
}

export function scoreForRules(category: YCat, dice: number[], festival = false): number {
  const raw = categoryScore(category, dice);
  if (!festival || raw <= 0) return raw;
  return counts(dice).some((count) => count === 5) ? raw * 2 : raw;
}

export function categoryScore(category: YCat, dice: number[]): number {
  const tally = counts(dice);
  const face = FACE[category];
  if (face) return dice.filter((die) => die === face).reduce((total, die) => total + die, 0);
  if (category === 'three') return tally.some((count) => count >= 3) ? sum(dice) : 0;
  if (category === 'four') return tally.some((count) => count >= 4) ? sum(dice) : 0;
  if (category === 'full') {
    const hasThree = tally.some((count) => count === 3);
    const hasTwo = tally.some((count) => count === 2);
    return hasThree && hasTwo ? 25 : 0;
  }
  if (category === 'small') return run(dice) >= 4 ? 30 : 0;
  if (category === 'large') return run(dice) >= 5 ? 40 : 0;
  if (category === 'yahtzee') return tally.some((count) => count === 5) ? 50 : 0;
  if (category === 'chance') return sum(dice);
  return 0;
}

export function upperTotal(sheet: YSheet): number {
  return UPPER.reduce((total, category) => total + (sheet[category] ?? 0), 0);
}

export function upperBonus(sheet: YSheet, line = 63): number {
  return upperTotal(sheet) >= line ? 35 : 0;
}

export function totalScore(sheet: YSheet, line = 63): number {
  const lower = LOWER.reduce((total, category) => total + (sheet[category] ?? 0), 0);
  return upperTotal(sheet) + upperBonus(sheet, line) + lower;
}

export function openCategories(sheet: YSheet): YCat[] {
  return CATEGORIES.filter((category) => sheet[category] === undefined);
}

export function sheetFull(sheet: YSheet): boolean {
  return openCategories(sheet).length === 0;
}

export function aiHolds(dice: number[], sheet: YSheet): boolean[] {
  const tally = counts(dice);
  if (categoryScore('yahtzee', dice) === 50 && sheet.yahtzee === undefined) return dice.map(() => true);
  if (categoryScore('large', dice) === 40 && sheet.large === undefined) return dice.map(() => true);
  if (categoryScore('full', dice) === 25 && sheet.full === undefined) return dice.map(() => true);
  for (let face = 1; face <= 6; face += 1) {
    if (tally[face] >= 3) return dice.map((die) => die === face);
  }
  const uniq = [...new Set(dice)].sort((left, right) => left - right);
  let best: number[] = [];
  let current: number[] = [];
  for (const face of uniq) {
    if (current.length === 0 || face === current[current.length - 1] + 1) current.push(face);
    else current = [face];
    if (current.length > best.length) best = [...current];
  }
  if (best.length >= 4 && (sheet.small === undefined || sheet.large === undefined)) {
    return dice.map((die) => best.includes(die));
  }
  for (let face = 6; face >= 1; face -= 1) {
    if (tally[face] === 2) return dice.map((die) => die === face);
  }
  if (best.length >= 3) return dice.map((die) => best.includes(die));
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

const SCRATCH: YCat[] = ['ones', 'twos', 'threes', 'fours', 'chance', 'fives', 'sixes', 'three', 'four', 'small', 'full', 'large', 'yahtzee'];

export function aiPickCategory(dice: number[], sheet: YSheet): YCat {
  const open = openCategories(sheet);
  const scored = open
    .map((category) => ({ category, score: categoryScore(category, dice) }))
    .filter((item) => item.score > 0)
    .sort((left, right) => right.score - left.score);
  if (scored[0]) return scored[0].category;
  for (const category of SCRATCH) if (open.includes(category)) return category;
  return open[0] ?? 'chance';
}

/** ピンゾロ100、ゾロ目90+目、シゴロ80、目あり10+目、役なし1、ヒフミ0。 */
export function ceeRank(dice: readonly number[]): number {
  const [a, b, c] = [...dice].sort((left, right) => left - right) as [number, number, number];
  if (a === 1 && b === 1 && c === 1) return 100;
  if (a === b && b === c) return 90 + a;
  if (a === 4 && b === 5 && c === 6) return 80;
  if (a === 1 && b === 2 && c === 3) return 0;
  if (a === b) return 10 + c;
  if (b === c) return 10 + a;
  return 1;
}

export function ceeName(rank: number): string {
  if (rank >= 100) return 'ピンゾロ';
  if (rank >= 90) return `アラシ ${rank - 90}`;
  if (rank >= 80) return 'シゴロ';
  if (rank >= 10) return `目 ${rank - 10}`;
  if (rank === 0) return 'ヒフミ';
  return '役なし';
}

/** 4個以上なら、1個を除いた3個のうち一番強い役。 */
export function ceeBest(dice: readonly number[]): number {
  if (dice.length <= 3) return ceeRank(dice);
  let best = 0;
  for (let skip = 0; skip < dice.length; skip += 1) {
    best = Math.max(best, ceeRank(dice.filter((_, index) => index !== skip)));
  }
  return best;
}

export function keepCee(rank: number, rollsLeft: number): boolean {
  if (rollsLeft <= 0) return true;
  if (rank >= 80) return true;
  if (rank >= 15 && rollsLeft === 1) return true;
  return false;
}

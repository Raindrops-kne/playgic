export function counts(dice: number[]): number[] {
  const tally = [0, 0, 0, 0, 0, 0, 0];
  for (const die of dice) if (die >= 1 && die <= 6) tally[die] += 1;
  return tally;
}

export function scoreDice(dice: number[]): number | null {
  if (dice.length === 0 || dice.length > 6) return null;
  const tally = counts(dice);
  if (dice.length === 6 && new Set(dice).size === 6) return 1500;
  if (dice.length === 6 && tally.filter((count) => count === 2).length === 3) return 750;
  if (dice.length === 6 && tally.filter((count) => count === 3).length === 2) return 2500;
  let score = 0;
  let used = 0;
  for (let face = 1; face <= 6; face += 1) {
    const count = tally[face] ?? 0;
    if (count >= 3) {
      const base = face === 1 ? 1000 : face * 100;
      score += base * (1 << (count - 3));
      used += count;
    } else if (face === 1) {
      score += 100 * count;
      used += count;
    } else if (face === 5) {
      score += 50 * count;
      used += count;
    } else if (count > 0) {
      return null;
    }
  }
  if (used !== dice.length || score <= 0) return null;
  return score;
}

export function hasScoringDice(dice: number[]): boolean {
  if (dice.length === 6 && (new Set(dice).size === 6 || counts(dice).filter((count) => count === 2).length === 3)) return true;
  if (dice.length === 6 && counts(dice).filter((count) => count === 3).length === 2) return true;
  const tally = counts(dice);
  for (let face = 1; face <= 6; face += 1) {
    if ((tally[face] ?? 0) >= 3) return true;
    if ((face === 1 || face === 5) && (tally[face] ?? 0) > 0) return true;
  }
  return false;
}

export function bestSelection(dice: number[]): { indexes: number[]; score: number } | null {
  let best: { indexes: number[]; score: number } | null = null;
  const limit = 1 << dice.length;
  for (let mask = 1; mask < limit; mask += 1) {
    const picked: number[] = [];
    const indexes: number[] = [];
    for (let index = 0; index < dice.length; index += 1) {
      if ((mask & (1 << index)) === 0) continue;
      const value = dice[index];
      if (value === undefined) continue;
      picked.push(value);
      indexes.push(index);
    }
    const score = scoreDice(picked);
    if (score === null) continue;
    if (!best || score > best.score || (score === best.score && indexes.length < best.indexes.length)) {
      best = { indexes, score };
    }
  }
  return best;
}

export function shouldBank(total: number, turnScore: number, diceLeft: number): boolean {
  if (total + turnScore >= 10000) return true;
  if (diceLeft === 6) return false;
  if (turnScore >= 800) return true;
  if (turnScore >= 400 && diceLeft <= 2) return true;
  return false;
}

export const FARKLE_GOAL = 10000;

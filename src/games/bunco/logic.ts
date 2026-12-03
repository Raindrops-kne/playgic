export function buncoRoll(dice: readonly number[], round: number): { points: number; again: boolean; bunco: boolean } {
  const matches = dice.filter((die) => die === round).length;
  if (matches === 3) return { points: 21, again: true, bunco: true };
  return { points: matches, again: matches > 0, bunco: false };
}

export const BUNCO_GOAL = 21;

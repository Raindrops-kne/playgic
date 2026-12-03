export function buncoRoll(
  dice: readonly number[],
  round: number,
  festival = false,
): { points: number; again: boolean; bunco: boolean } {
  const matches = dice.filter((die) => die === round).length;
  if (matches === 3) return { points: festival ? 42 : 21, again: true, bunco: true };
  if (festival && matches === 2) return { points: 4, again: true, bunco: false };
  return { points: matches, again: matches > 0, bunco: false };
}

export const BUNCO_GOAL = 21;

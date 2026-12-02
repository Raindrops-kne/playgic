export const PIG_GOAL = 100;

export function pigHold(total: number, turn: number): boolean {
  if (total + turn >= PIG_GOAL) return true;
  return turn >= 20;
}

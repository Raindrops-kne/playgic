export const PIG_GOAL = 100;

export function pigHold(total: number, turn: number, goal = PIG_GOAL): boolean {
  if (total + turn >= goal) return true;
  return turn >= (goal <= 50 ? 12 : 20);
}

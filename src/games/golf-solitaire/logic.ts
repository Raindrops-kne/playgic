import type { Card } from '../shared/cards';

export function golfTouches(waste: Card, card: Card, wrap = false): boolean {
  const gap = Math.abs(waste.rank - card.rank);
  return gap === 1 || (wrap && gap === 12);
}

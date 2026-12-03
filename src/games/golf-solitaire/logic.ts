import type { Card } from '../shared/cards';

export function golfTouches(waste: Card, card: Card): boolean {
  return Math.abs(waste.rank - card.rank) === 1;
}

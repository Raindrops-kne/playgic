import { freshDeck, shuffle, type Card } from '../shared/cards';

export function highLowValue(card: Card): number {
  return card.rank === 1 ? 14 : card.rank;
}

export function guessHolds(current: Card, next: Card, guess: 'high' | 'low'): boolean {
  const left = highLowValue(current);
  const right = highLowValue(next);
  if (left === right) return false;
  return guess === 'high' ? right > left : right < left;
}

export function highLowDeck(rng: () => number = Math.random): Card[] {
  return shuffle(freshDeck(), rng);
}

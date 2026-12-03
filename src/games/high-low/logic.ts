import { freshDeck, shuffle, type Card } from '../shared/cards';

export function highLowValue(card: Card, aceLow = false): number {
  if (aceLow) return card.rank;
  return card.rank === 1 ? 14 : card.rank;
}

export function guessHolds(current: Card, next: Card, guess: 'high' | 'low', aceLow = false): boolean {
  const left = highLowValue(current, aceLow);
  const right = highLowValue(next, aceLow);
  if (left === right) return false;
  return guess === 'high' ? right > left : right < left;
}

export type HighLowHit = 'miss' | 'hit' | 'surge';

export function highLowResult(current: Card, next: Card, guess: 'high' | 'low', festival = false): HighLowHit {
  if (festival && current.rank === next.rank) return 'surge';
  if (festival && (current.rank === 1 || next.rank === 1)) return 'hit';
  return guessHolds(current, next, guess, false) ? 'hit' : 'miss';
}

export function highLowDeck(rng: () => number = Math.random): Card[] {
  return shuffle(freshDeck(), rng);
}

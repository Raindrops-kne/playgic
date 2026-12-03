import { freshDeck, shuffle, type Card } from '../shared/cards';

export function dealClock(rng: () => number = Math.random): Card[][] {
  const deck = shuffle(freshDeck(), rng);
  return Array.from({ length: 13 }, (_, index) => deck.slice(index * 4, index * 4 + 4));
}

export function clockPile(card: Card): number {
  return card.rank === 13 ? 0 : card.rank;
}

export function clockStep(piles: Card[][], current: number): { piles: Card[][]; current: number; card: Card } | null {
  const next = piles.map((pile) => pile.slice());
  const pile = next[current];
  if (!pile?.length) return null;
  const card = pile.pop()!;
  return { piles: next, current: clockPile(card), card };
}

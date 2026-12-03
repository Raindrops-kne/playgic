import { freshDeck, shuffle, type Card } from '../shared/cards';

export function dealClock(rng: () => number = Math.random, perPile = 4): Card[][] {
  const deck = shuffle(freshDeck(), rng);
  const count = perPile === 3 ? 3 : 4;
  return Array.from({ length: 13 }, (_, index) => deck.slice(index * count, index * count + count));
}

export function clockPile(card: Card): number {
  return card.rank === 13 ? 0 : card.rank;
}

export function clockNeighbor(piles: readonly (readonly Card[])[], current: number): { piles: Card[][]; card: Card | null } {
  const next = piles.map((pile) => pile.slice());
  const pile = next[(current + 1) % 13];
  if (!pile?.length) return { piles: next, card: null };
  return { piles: next, card: pile.pop() ?? null };
}

export function clockStep(piles: Card[][], current: number): { piles: Card[][]; current: number; card: Card } | null {
  const next = piles.map((pile) => pile.slice());
  const pile = next[current];
  if (!pile?.length) return null;
  const card = pile.pop()!;
  return { piles: next, current: clockPile(card), card };
}

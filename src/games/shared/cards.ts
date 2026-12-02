export type Suit = 0 | 1 | 2 | 3;

export interface Card {
  suit: Suit;
  rank: number;
}

export const SUIT_GLYPH = ['♠', '♥', '♦', '♣'] as const;

export function isRed(card: Card): boolean {
  return card.suit === 1 || card.suit === 2;
}

export function rankLabel(rank: number): string {
  return ['', 'A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'][rank] ?? String(rank);
}

export function cardLabel(card: Card): string {
  return `${rankLabel(card.rank)}${SUIT_GLYPH[card.suit]}`;
}

export function freshDeck(): Card[] {
  const cards: Card[] = [];
  for (let suit = 0; suit < 4; suit += 1) {
    for (let rank = 1; rank <= 13; rank += 1) cards.push({ suit: suit as Suit, rank });
  }
  return cards;
}

export function shuffle<T>(items: readonly T[], rng: () => number = Math.random): T[] {
  const next = items.slice();
  for (let index = next.length - 1; index > 0; index -= 1) {
    const swap = Math.floor(rng() * (index + 1));
    const current = next[index]!;
    next[index] = next[swap]!;
    next[swap] = current;
  }
  return next;
}

export function handTotal(cards: readonly Card[]): number {
  let total = 0;
  let aces = 0;
  for (const card of cards) {
    if (card.rank === 1) {
      aces += 1;
      total += 11;
    } else total += Math.min(card.rank, 10);
  }
  while (total > 21 && aces > 0) {
    total -= 10;
    aces -= 1;
  }
  return total;
}

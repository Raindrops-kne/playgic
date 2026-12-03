import { freshDeck, handTotal, shuffle, type Card } from '../shared/cards';

export const STARTING_CHIPS = 1000;

export interface BlackjackDeal {
  deck: Card[];
  player: Card[];
  dealer: Card[];
}

export function dealBlackjack(rng: () => number = Math.random): BlackjackDeal {
  const deck = shuffle(freshDeck(), rng);
  return {
    player: [deck.pop()!, deck.pop()!],
    dealer: [deck.pop()!, deck.pop()!],
    deck,
  };
}

export function hitCard(deck: Card[], hand: Card[]): { deck: Card[]; hand: Card[] } | null {
  if (deck.length === 0) return null;
  const nextDeck = deck.slice();
  const card = nextDeck.pop();
  if (!card) return null;
  return { deck: nextDeck, hand: [...hand, card] };
}

export function isNatural(hand: readonly Card[]): boolean {
  return hand.length === 2 && handTotal(hand) === 21;
}

export function isSoft17(hand: readonly Card[]): boolean {
  let total = 0;
  let aces = 0;
  for (const card of hand) {
    if (card.rank === 1) {
      aces += 1;
      total += 11;
    } else total += Math.min(card.rank, 10);
  }
  while (total > 21 && aces > 0) {
    total -= 10;
    aces -= 1;
  }
  return total === 17 && aces > 0;
}

export function dealerPlays(deck: Card[], dealer: Card[], hitSoft17 = false): { deck: Card[]; dealer: Card[] } {
  let nextDeck = deck.slice();
  let hand = dealer.slice();
  while (handTotal(hand) < 17 || (hitSoft17 && isSoft17(hand))) {
    const drawn = hitCard(nextDeck, hand);
    if (!drawn) break;
    nextDeck = drawn.deck;
    hand = drawn.hand;
  }
  return { deck: nextDeck, dealer: hand };
}

export function settleChips(player: readonly Card[], dealer: readonly Card[], bet: number, chips: number, festival = false): number {
  const playerTotal = handTotal(player);
  const dealerTotal = handTotal(dealer);
  if (isNatural(player) && isNatural(dealer)) return chips;
  if (playerTotal > 21) return chips - bet;
  if (dealerTotal > 21 || playerTotal > dealerTotal) {
    if (festival && playerTotal === 21) return chips + bet * 3;
    if (isNatural(player)) return chips + Math.floor(bet * 1.5);
    return chips + bet;
  }
  if (playerTotal < dealerTotal) return chips - bet;
  return chips;
}

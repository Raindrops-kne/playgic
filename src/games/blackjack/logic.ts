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

export function dealerPlays(deck: Card[], dealer: Card[]): { deck: Card[]; dealer: Card[] } {
  let nextDeck = deck.slice();
  let hand = dealer.slice();
  while (handTotal(hand) < 17) {
    const drawn = hitCard(nextDeck, hand);
    if (!drawn) break;
    nextDeck = drawn.deck;
    hand = drawn.hand;
  }
  return { deck: nextDeck, dealer: hand };
}

export function settleChips(player: readonly Card[], dealer: readonly Card[], bet: number, chips: number): number {
  const playerTotal = handTotal(player);
  const dealerTotal = handTotal(dealer);
  if (isNatural(player) && isNatural(dealer)) return chips;
  if (isNatural(player)) return chips + Math.floor(bet * 1.5);
  if (playerTotal > 21) return chips - bet;
  if (dealerTotal > 21 || playerTotal > dealerTotal) return chips + bet;
  if (playerTotal < dealerTotal) return chips - bet;
  return chips;
}

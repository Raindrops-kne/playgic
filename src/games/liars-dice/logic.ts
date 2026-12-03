export interface Bid {
  count: number;
  face: number;
}

export function bidLegal(previous: Bid | null, next: Bid, diceOnTable: number): boolean {
  if (next.count < 1 || next.count > diceOnTable || next.face < 1 || next.face > 6) return false;
  if (!previous) return true;
  return next.count > previous.count || (next.count === previous.count && next.face > previous.face);
}

export function matchingDice(hands: readonly (readonly number[])[], face: number, wild = false): number {
  let total = 0;
  for (const hand of hands) {
    for (const die of hand) if (die === face || (wild && face !== 1 && die === 1)) total += 1;
  }
  return total;
}

/** 宣言どおり以上の目があるとき true。ダウトした側がダイスを失う。 */
export function bidStands(hands: readonly (readonly number[])[], bid: Bid, wild = false): boolean {
  return matchingDice(hands, bid.face, wild) >= bid.count;
}

export function rollHand(count: number, rng: () => number = Math.random): number[] {
  return Array.from({ length: count }, () => 1 + Math.floor(rng() * 6));
}

export function suggestBid(
  own: readonly number[],
  opponentDice: number,
  previous: Bid | null,
  diceOnTable: number,
  wild = false,
): Bid | 'doubt' {
  const expected = (face: number) =>
    own.filter((die) => die === face || (wild && face !== 1 && die === 1)).length + opponentDice / 6;
  if (previous && expected(previous.face) + 0.35 < previous.count) return 'doubt';
  const options: Bid[] = [];
  for (let face = 1; face <= 6; face += 1) {
    const count = Math.min(diceOnTable, Math.max(1, Math.round(expected(face))));
    const bid = { count, face };
    if (bidLegal(previous, bid, diceOnTable)) options.push(bid);
    const raised = { count: Math.min(diceOnTable, count + 1), face };
    if (bidLegal(previous, raised, diceOnTable)) options.push(raised);
  }
  if (!options.length) return 'doubt';
  options.sort((a, b) => a.count - b.count || a.face - b.face);
  return options[0]!;
}

import { freshDeck, isRed, shuffle, type Card } from '../shared/cards';

export interface FreeCellState {
  columns: Card[][];
  free: Array<Card | null>;
  foundations: Array<Card | null>;
}

export function dealFreecell(rng: () => number = Math.random, freeCells = 4): FreeCellState {
  const deck = shuffle(freshDeck(), rng);
  const columns = Array.from({ length: 8 }, () => [] as Card[]);
  deck.forEach((card, index) => columns[index % 8]!.push(card));
  const cells = Math.min(6, Math.max(1, freeCells));
  return { columns, free: Array.from({ length: cells }, () => null), foundations: [null, null, null, null] };
}

export function canTableau(card: Card, target: Card | null): boolean {
  if (!target) return true;
  return isRed(card) !== isRed(target) && card.rank + 1 === target.rank;
}

export function canFoundation(card: Card, top: Card | null): boolean {
  if (!top) return card.rank === 1;
  return card.suit === top.suit && card.rank === top.rank + 1;
}

export function builtRun(column: readonly Card[], start: number): boolean {
  for (let index = start; index < column.length - 1; index += 1) {
    const current = column[index];
    const next = column[index + 1];
    if (!current || !next || !canTableau(next, current)) return false;
  }
  return start >= 0 && start < column.length;
}

export function freecellRoom(freeCells: number, emptyColumns: number, ontoEmpty: boolean): number {
  const empties = ontoEmpty ? Math.max(0, emptyColumns - 1) : emptyColumns;
  return (freeCells + 1) * 2 ** empties;
}

export function foundationSafe(state: FreeCellState, card: Card): boolean {
  if (!canFoundation(card, state.foundations[card.suit] ?? null)) return false;
  if (card.rank <= 2) return true;
  const other = [0, 1, 2, 3].filter((suit) => isRed({ suit: suit as Card['suit'], rank: 1 }) !== isRed(card));
  return other.every((suit) => (state.foundations[suit]?.rank ?? 0) >= card.rank - 1);
}

export function freecellWon(state: FreeCellState): boolean {
  return state.foundations.reduce((sum, card) => sum + (card?.rank ?? 0), 0) === 52;
}

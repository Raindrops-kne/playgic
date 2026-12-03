import { freshDeck, isRed, shuffle, type Card } from '../shared/cards';

export interface PileCard extends Card {
  up: boolean;
}

export interface Solitaire {
  tableau: PileCard[][];
  stock: PileCard[];
  waste: PileCard[];
  foundations: PileCard[][];
}

function pileCard(card: Card, up = false): PileCard {
  return { suit: card.suit, rank: card.rank, up };
}

export function dealSolitaire(rng: () => number = Math.random): Solitaire {
  const deck = shuffle(freshDeck(), rng).map((card) => pileCard(card));
  const tableau: PileCard[][] = [];
  for (let column = 0; column < 7; column += 1) {
    const pile = deck.splice(0, column + 1);
    const top = pile[pile.length - 1];
    if (top) top.up = true;
    tableau.push(pile);
  }
  return { tableau, stock: deck, waste: [], foundations: [[], [], [], []] };
}

export function canDropOnTableau(card: Card, column: readonly PileCard[]): boolean {
  const top = column[column.length - 1];
  if (!top) return card.rank === 13;
  return top.up && isRed(card) !== isRed(top) && card.rank + 1 === top.rank;
}

export function canDropOnFoundation(card: Card, pile: readonly PileCard[]): boolean {
  const top = pile[pile.length - 1];
  if (!top) return card.rank === 1;
  return card.suit === top.suit && card.rank === top.rank + 1;
}

export function movableRun(column: readonly PileCard[], index: number): boolean {
  const start = column[index];
  if (!start?.up) return false;
  for (let cursor = index; cursor < column.length - 1; cursor += 1) {
    const current = column[cursor];
    const next = column[cursor + 1];
    if (!current || !next?.up || isRed(current) === isRed(next) || current.rank !== next.rank + 1) return false;
  }
  return true;
}

function clone(state: Solitaire): Solitaire {
  return {
    tableau: state.tableau.map((column) => column.map((card) => ({ ...card }))),
    stock: state.stock.map((card) => ({ ...card })),
    waste: state.waste.map((card) => ({ ...card })),
    foundations: state.foundations.map((pile) => pile.map((card) => ({ ...card }))),
  };
}

function revealTop(column: PileCard[]): void {
  const top = column[column.length - 1];
  if (top) top.up = true;
}

export function drawStock(state: Solitaire, count = 1): Solitaire {
  const next = clone(state);
  if (next.stock.length === 0) {
    next.stock = next.waste.reverse().map((card) => ({ ...card, up: false }));
    next.waste = [];
    return next;
  }
  const take = Math.min(Math.max(count, 1), next.stock.length);
  for (let index = 0; index < take; index += 1) {
    const card = next.stock.pop();
    if (card) next.waste.push({ ...card, up: true });
  }
  return next;
}

export function moveWasteToTableau(state: Solitaire, column: number): Solitaire | null {
  const card = state.waste[state.waste.length - 1];
  const target = state.tableau[column];
  if (!card || !target || !canDropOnTableau(card, target)) return null;
  const next = clone(state);
  next.waste.pop();
  next.tableau[column]?.push({ ...card, up: true });
  return next;
}

export function moveWasteToFoundation(state: Solitaire): Solitaire | null {
  const card = state.waste[state.waste.length - 1];
  if (!card) return null;
  const pile = state.foundations[card.suit];
  if (!pile || !canDropOnFoundation(card, pile)) return null;
  const next = clone(state);
  next.waste.pop();
  next.foundations[card.suit]?.push({ ...card, up: true });
  return next;
}

export function moveTableau(state: Solitaire, from: number, index: number, to: number): Solitaire | null {
  const source = state.tableau[from];
  const target = state.tableau[to];
  const card = source?.[index];
  if (!source || !target || !card || from === to || !movableRun(source, index) || !canDropOnTableau(card, target)) return null;
  const next = clone(state);
  const moving = next.tableau[from]?.splice(index) ?? [];
  next.tableau[to]?.push(...moving);
  const left = next.tableau[from];
  if (left) revealTop(left);
  return next;
}

export function moveTableauToFoundation(state: Solitaire, column: number): Solitaire | null {
  const source = state.tableau[column];
  const card = source?.[source.length - 1];
  if (!source || !card?.up) return null;
  const pile = state.foundations[card.suit];
  if (!pile || !canDropOnFoundation(card, pile)) return null;
  const next = clone(state);
  next.tableau[column]?.pop();
  next.foundations[card.suit]?.push({ ...card, up: true });
  const left = next.tableau[column];
  if (left) revealTop(left);
  return next;
}

function foundationReady(card: Card, state: Solitaire): boolean {
  if (!canDropOnFoundation(card, state.foundations[card.suit] ?? [])) return false;
  if (card.rank <= 2) return true;
  const redReady = (state.foundations[1]?.length ?? 0) >= card.rank - 1 && (state.foundations[2]?.length ?? 0) >= card.rank - 1;
  const blackReady = (state.foundations[0]?.length ?? 0) >= card.rank - 1 && (state.foundations[3]?.length ?? 0) >= card.rank - 1;
  return isRed(card) ? blackReady : redReady;
}

export function festivalFoundations(state: Solitaire): Solitaire {
  let next = clone(state);
  for (let guard = 0; guard < 20; guard += 1) {
    let moved = false;
    for (let suit = 0; suit < 4; suit += 1) {
      const have = next.foundations[suit]?.length ?? 0;
      if (have === 0) continue;
      const need = have + 1;
      const waste = next.waste.at(-1);
      if (waste && waste.suit === suit && waste.rank === need) {
        const applied = moveWasteToFoundation(next);
        if (applied) {
          next = applied;
          moved = true;
          continue;
        }
      }
      for (let column = 0; column < next.tableau.length; column += 1) {
        const card = next.tableau[column]?.at(-1);
        if (!card?.up || card.suit !== suit || card.rank !== need) continue;
        const applied = moveTableauToFoundation(next, column);
        if (applied) {
          next = applied;
          moved = true;
          break;
        }
      }
    }
    if (!moved) break;
  }
  return next;
}

export function autoCollect(state: Solitaire): Solitaire {
  let next = clone(state);
  let moved = true;
  while (moved) {
    moved = false;
    const waste = next.waste[next.waste.length - 1];
    if (waste && foundationReady(waste, next)) {
      const applied = moveWasteToFoundation(next);
      if (applied) {
        next = applied;
        moved = true;
        continue;
      }
    }
    for (let column = 0; column < next.tableau.length; column += 1) {
      const top = next.tableau[column]?.[next.tableau[column].length - 1];
      if (!top?.up || !foundationReady(top, next)) continue;
      const applied = moveTableauToFoundation(next, column);
      if (applied) {
        next = applied;
        moved = true;
        break;
      }
    }
  }
  const open = next.stock.length === 0 && next.waste.length === 0 && next.tableau.every((column) => column.every((card) => card.up));
  if (!open) return next;
  let swept = true;
  while (swept) {
    swept = false;
    for (let column = 0; column < next.tableau.length; column += 1) {
      const applied = moveTableauToFoundation(next, column);
      if (applied) {
        next = applied;
        swept = true;
      }
    }
  }
  return next;
}

export function solitaireWon(state: Solitaire): boolean {
  return state.foundations.reduce((total, pile) => total + pile.length, 0) === 52;
}

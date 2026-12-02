import { describe, expect, it } from 'vitest';
import { canDropOnFoundation, canDropOnTableau, dealSolitaire, movableRun, moveTableau, type PileCard } from './logic';

function card(suit: PileCard['suit'], rank: number, up = true): PileCard {
  return { suit, rank, up };
}

describe('ソリティアの移動', () => {
  it('赤黒の降順と、Aからの組札だけを受け付ける', () => {
    expect(canDropOnTableau(card(1, 7), [card(0, 8)])).toBe(true);
    expect(canDropOnTableau(card(0, 7), [card(2, 8)])).toBe(true);
    expect(canDropOnTableau(card(1, 7), [card(1, 8)])).toBe(false);
    expect(canDropOnTableau(card(0, 13), [])).toBe(true);
    expect(canDropOnTableau(card(0, 12), [])).toBe(false);
    expect(canDropOnFoundation(card(0, 1), [])).toBe(true);
    expect(canDropOnFoundation(card(0, 2), [card(0, 1)])).toBe(true);
    expect(canDropOnFoundation(card(1, 2), [card(0, 1)])).toBe(false);
  });

  it('表向きの降順だけをまとめて動かせる', () => {
    const run = [card(0, 8), card(1, 7), card(0, 6)];
    expect(movableRun(run, 0)).toBe(true);
    expect(movableRun([card(0, 8), card(3, 7)], 0)).toBe(false);
    const state = dealSolitaire(() => 0.2);
    expect(state.tableau).toHaveLength(7);
    expect(state.tableau.reduce((total, column) => total + column.length, 0) + state.stock.length).toBe(52);
    const king = card(0, 13);
    const parked = {
      ...state,
      tableau: state.tableau.map((column, index) => (index === 0 ? [] : column)),
      waste: [king],
    };
    const moved = moveTableau(
      { ...parked, waste: [], tableau: parked.tableau.map((column, index) => (index === 1 ? [king] : column)) },
      1,
      0,
      0,
    );
    expect(moved?.tableau[0]?.[0]?.rank).toBe(13);
    expect(moved?.tableau[1]).toHaveLength(0);
  });
});

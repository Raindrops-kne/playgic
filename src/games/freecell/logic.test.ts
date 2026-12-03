import { describe, expect, it } from 'vitest';
import type { Card } from '../shared/cards';
import { builtRun, canFoundation, canTableau, freecellRoom } from './logic';

const card = (suit: Card['suit'], rank: number): Card => ({ suit, rank });

describe('フリーセルの移動', () => {
  it('赤黒の降順と、組札の同スート昇順を判定する', () => {
    expect(canTableau(card(1, 7), card(0, 8))).toBe(true);
    expect(canTableau(card(1, 7), card(2, 8))).toBe(false);
    expect(canTableau(card(0, 13), null)).toBe(true);
    expect(canFoundation(card(0, 1), null)).toBe(true);
    expect(canFoundation(card(0, 2), card(0, 1))).toBe(true);
    expect(canFoundation(card(1, 2), card(0, 1))).toBe(false);
  });

  it('空きセルと空列から、一度に動かせる枚数を出す', () => {
    expect(freecellRoom(0, 0, false)).toBe(1);
    expect(freecellRoom(4, 0, false)).toBe(5);
    expect(freecellRoom(1, 1, true)).toBe(2);
    expect(builtRun([card(0, 8), card(1, 7), card(0, 6)], 0)).toBe(true);
    expect(builtRun([card(0, 8), card(3, 7)], 0)).toBe(false);
  });
});

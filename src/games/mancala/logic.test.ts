import { describe, expect, it } from 'vitest';
import { initialMancala, sow, type Mancala } from './logic';

function state(pits: number[], turn: 0 | 1 = 0): Mancala {
  return { pits, turn, over: false, winner: 2 };
}

describe('マンカラの種まき', () => {
  it('最後の石が自分のゴールに入ると連続手番', () => {
    const result = sow(initialMancala(), 2);
    expect(result?.path.at(-1)).toBe(6);
    expect(result?.extra).toBe(true);
    expect(result?.state.turn).toBe(0);
    expect(result?.state.pits[2]).toBe(0);
    expect(result?.state.pits[6]).toBe(1);
  });

  it('空の自陣に入ると向かいの石を取る', () => {
    const result = sow(state([4, 0, 1, 0, 0, 0, 0, 2, 0, 5, 0, 0, 1, 0]), 2);
    expect(result?.captured).toBe(true);
    expect(result?.state.over).toBe(false);
    expect(result?.state.pits[3]).toBe(0);
    expect(result?.state.pits[9]).toBe(0);
    expect(result?.state.pits[6]).toBe(6);
    expect(result?.state.turn).toBe(1);
  });

  it('片側が空になると残りを持ち主のゴールへ入れる', () => {
    const result = sow(state([0, 0, 0, 0, 0, 1, 10, 1, 0, 0, 0, 0, 2, 8]), 5);
    expect(result?.state.over).toBe(true);
    expect(result?.state.pits.slice(0, 6).every((count) => count === 0)).toBe(true);
    expect(result?.state.pits.slice(7, 13).every((count) => count === 0)).toBe(true);
    expect((result?.state.pits[6] ?? 0) + (result?.state.pits[13] ?? 0)).toBe(22);
  });

  it('向かいが空なら横取りしない', () => {
    const result = sow(state([0, 0, 1, 0, 0, 4, 0, 0, 0, 0, 0, 0, 1, 0]), 2);
    expect(result?.captured).toBe(false);
    expect(result?.state.pits[3]).toBe(1);
  });
});

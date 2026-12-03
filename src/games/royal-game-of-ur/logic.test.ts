import { describe, expect, it } from 'vitest';
import { applyUr, urFinished, urMoves, urStart } from './logic';

describe('ウルの王室ゲームの判定', () => {
  it('共有路では取り、ロゼッタでは取れず、止まると連続手番になる', () => {
    const state = urStart();
    state.pieces[0][0] = 4;
    state.pieces[1][0] = 6;
    expect(urMoves(state, 0, 2)).toContainEqual({ piece: 0, to: 6, capture: 0 });

    const safe = urStart();
    safe.pieces[0][0] = 6;
    safe.pieces[1][0] = 7;
    expect(urMoves(safe, 0, 1).some((move) => move.to === 7)).toBe(false);

    const landed = urStart();
    landed.pieces[0][0] = 6;
    expect(applyUr(landed, 0, { piece: 0, to: 7, capture: -1 }).again).toBe(true);
  });

  it('ちょうど上がり、7駒が上がると勝ち', () => {
    const state = urStart();
    state.pieces[0] = [13, 14, 14, 14, 14, 14, 14];
    expect(urMoves(state, 0, 2)).toEqual([]);
    const off = applyUr(state, 0, { piece: 0, to: 14, capture: -1 });
    expect(off.state.pieces[0][0]).toBe(14);
    off.state.pieces[0] = Array(7).fill(14);
    expect(urFinished(off.state, 0)).toBe(true);
  });
});

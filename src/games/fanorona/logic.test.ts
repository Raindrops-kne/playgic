import { describe, expect, it } from 'vitest';
import { applyFan, capturedLine, chainMoves, fanMoves } from './logic';

describe('ファノロナの連続捕獲', () => {
  it('近づくと前方の列を、離れると後方の列を取る', () => {
    const board = Array<number>(45).fill(0);
    board[19] = 1;
    board[21] = 2;
    board[22] = 2;
    board[23] = 2;
    const approach = fanMoves(board, 1).find((move) => move.from === 19 && move.to === 20 && move.approach);
    expect(approach?.taken).toEqual([21, 22, 23]);

    const away = Array<number>(45).fill(0);
    away[18] = 2;
    away[19] = 2;
    away[20] = 1;
    const withdraw = fanMoves(away, 1).find((move) => move.from === 20 && move.to === 21 && !move.approach);
    expect(withdraw?.taken).toEqual([19, 18]);
    expect(fanMoves(away, 1, null, true).some((move) => move.from === 20 && move.to === 21 && move.taken.length > 0)).toBe(false);
  });

  it('取った直後は来た方向へは戻れない', () => {
    const board = Array<number>(45).fill(0);
    board[18] = 2;
    board[19] = 1;
    board[21] = 2;
    board[38] = 2;
    const move = fanMoves(board, 1).find((item) => item.from === 19 && item.to === 20 && item.approach);
    expect(move?.taken).toEqual([21]);
    const next = applyFan(board, move!);
    const chain = chainMoves(next, 1, 20, [0, 1]);
    expect(chain.some((item) => item.to === 19)).toBe(false);
    expect(chain.some((item) => item.to === 29 && item.taken.includes(38))).toBe(true);
  });
});

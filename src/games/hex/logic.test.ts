import { describe, expect, it } from 'vitest';
import { hexIndex, hexWinner } from './logic';

function empty(size: number): number[] {
  return Array<number>(size * size).fill(0);
}

describe('ヘックスの連結', () => {
  it('左の辺から右の辺まで自分の駒がつながると勝ち', () => {
    const board = empty(3);
    board[hexIndex(0, 0, 3)] = 1;
    board[hexIndex(1, 0, 3)] = 1;
    board[hexIndex(2, 0, 3)] = 1;
    expect(hexWinner(board, 3)).toBe(1);
  });

  it('斜め隣も接続で、離れた対辺はまだ勝ちではない', () => {
    const linked = empty(2);
    linked[hexIndex(0, 1, 2)] = 1;
    linked[hexIndex(1, 0, 2)] = 1;
    expect(hexWinner(linked, 2)).toBe(1);
    const apart = empty(2);
    apart[hexIndex(0, 0, 2)] = 1;
    apart[hexIndex(1, 1, 2)] = 1;
    expect(hexWinner(apart, 2)).toBe(0);
  });

  it('上の辺から下の辺への接続と、相手の駒ではつながらない', () => {
    const board = empty(3);
    board[hexIndex(1, 0, 3)] = 2;
    board[hexIndex(1, 1, 3)] = 2;
    board[hexIndex(0, 2, 3)] = 2;
    expect(hexWinner(board, 3)).toBe(2);
    const blocked = empty(3);
    blocked[hexIndex(0, 1, 3)] = 1;
    blocked[hexIndex(1, 1, 3)] = 2;
    blocked[hexIndex(2, 1, 3)] = 1;
    expect(hexWinner(blocked, 3)).toBe(0);
  });
});

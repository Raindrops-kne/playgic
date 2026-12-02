import { describe, expect, it } from 'vitest';
import { boardCells, pieceMoves, tipCells } from './logic';

describe('チャイニーズチェッカーの盤', () => {
  it('121穴で、対角の陣地は10穴', () => {
    expect(boardCells()).toHaveLength(121);
    expect(tipCells(1)).toHaveLength(10);
    expect(tipCells(-1)).toHaveLength(10);
  });

  it('隣接へ進み、駒を飛び越えられる', () => {
    const board = new Set(boardCells());
    const occupied = new Set(['1,0']);
    const moves = pieceMoves('0,0', occupied, board);
    expect(moves.some((move) => move.to === '0,1' && !move.hop)).toBe(true);
    expect(moves.some((move) => move.to === '2,0' && move.hop)).toBe(true);
    expect(moves.some((move) => move.to === '1,0')).toBe(false);
  });
});

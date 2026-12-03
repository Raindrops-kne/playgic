import { describe, expect, it } from 'vitest';
import { appendRemaining, burstCells, connects, firstPair, isPair } from './logic';

describe('マッチングナンバーズの接続', () => {
  it('同じ行の空きマスを飛び越え、間に数字があるとつながらない', () => {
    const open = [7, null, 3];
    expect(isPair(open, 3, 0, 2)).toBe(true);
    expect(isPair([7, 1, 3], 3, 0, 2)).toBe(false);
  });

  it('斜めの隣と、行末から次行先頭につながる', () => {
    const diagonal = [1, 2, 3, 9, 7, 8];
    expect(connects(diagonal, 3, 2, 4)).toBe(true);
    expect(isPair(diagonal, 3, 2, 4)).toBe(true);
    const wrap = [4, 1, 3, 7, 2, 2];
    expect(isPair(wrap, 3, 2, 3)).toBe(true);
    expect(firstPair(wrap, 3)).toEqual([2, 3]);
  });

  it('同じ数字でも、間がふさがっていればペアにならない', () => {
    expect(isPair([4, 9, 4], 3, 0, 2)).toBe(false);
    expect(isPair([4, null, 4], 3, 0, 2)).toBe(true);
    expect(isPair([6, 6], 2, 0, 1)).toBe(true);
    expect(isPair([7, null, 3], 3, 0, 2, true)).toBe(false);
    expect(isPair([4, null, 4], 3, 0, 2, true)).toBe(true);
  });

  it('変則の巻き込みは、ペアの隣の同じ数字だけを返す', () => {
    const values = [4, 4, 9, 4, 1, 4];
    expect(burstCells(values, 3, 0, 1).sort((a, b) => a - b)).toEqual([3]);
    expect(burstCells([7, null, 3], 3, 0, 2)).toEqual([]);
  });

  it('残った数字を次の行から追加する', () => {
    expect(appendRemaining([1, null, 2], 3)).toEqual([1, null, 2, 1, 2, null]);
    expect(appendRemaining([1, null, 2, 3], 3)).toEqual([1, null, 2, 3, null, null, 1, 2, 3]);
  });
});

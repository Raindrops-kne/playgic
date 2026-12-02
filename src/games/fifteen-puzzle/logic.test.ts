import { describe, expect, it } from 'vitest';
import { inversionCount, isSolvable, isSolvedBoard, shuffleFifteen, slideTile, solvedBoard } from './logic';

describe('15パズルの可解性', () => {
  it('完成形は可解で、隣接しない入れ替えは不可解', () => {
    const solved = solvedBoard();
    expect(isSolvedBoard(solved)).toBe(true);
    expect(inversionCount(solved)).toBe(0);
    expect(isSolvable(solved)).toBe(true);
    const swapped = solved.slice();
    swapped[0] = 2;
    swapped[1] = 1;
    expect(isSolvable(swapped)).toBe(false);
  });

  it('シャッフルは必ず解けて、1手で空白と隣が入れ替わる', () => {
    for (let trial = 0; trial < 20; trial += 1) {
      const board = shuffleFifteen(() => ((trial + 1) * 17 + 3) % 100 / 100);
      expect(isSolvable(board)).toBe(true);
      expect(board.slice().sort((a, b) => a - b)).toEqual(solvedBoard().sort((a, b) => a - b));
    }
    const moved = slideTile(solvedBoard(), 14);
    expect(moved?.[14]).toBe(0);
    expect(moved?.[15]).toBe(15);
    expect(slideTile(solvedBoard(), 0)).toBeNull();
  });
});

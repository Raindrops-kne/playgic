import { describe, expect, it } from 'vitest';
import { conflictCells, generateSudoku, isSolved, solutionCount } from './logic';

describe('数独の生成と検証', () => {
  it('初級の問題は一意解で、完成盤に矛盾がない', () => {
    const { puzzle, solution } = generateSudoku('easy', () => 0.37);
    expect(isSolved(solution)).toBe(true);
    expect(puzzle.filter((value) => value > 0).length).toBeGreaterThan(20);
    puzzle.forEach((value, index) => {
      if (value > 0) expect(value).toBe(solution[index]);
    });
    expect(solutionCount(puzzle, 2)).toBe(1);
  });

  it('同じ行の重複を指摘する', () => {
    const board = Array.from({ length: 81 }, () => 0);
    board[0] = 5;
    board[1] = 5;
    expect(conflictCells(board)).toEqual(expect.arrayContaining([0, 1]));
    board[1] = 6;
    expect(conflictCells(board)).toEqual([]);
  });
});

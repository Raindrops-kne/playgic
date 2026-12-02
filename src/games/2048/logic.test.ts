import { describe, expect, it } from 'vitest';
import { slideBoard, slideRow } from './logic';

describe('2048のスライド', () => {
  it('同じ数字を一度だけ合体し、連鎖はその手では起きない', () => {
    expect(slideRow([2, 2, 2, 2])).toEqual({ row: [4, 4, 0, 0], score: 8 });
    expect(slideRow([4, 4, 8, 0])).toEqual({ row: [8, 8, 0, 0], score: 8 });
    expect(slideRow([2, 2, 4, 4])).toEqual({ row: [4, 8, 0, 0], score: 12 });
  });

  it('上下にも列を寄せる', () => {
    const board = [2, 0, 0, 0, 2, 0, 0, 0, 4, 0, 0, 0, 4, 0, 0, 0];
    const up = slideBoard(board, 'up');
    expect(up.board.slice(0, 4)).toEqual([4, 0, 0, 0]);
    expect(up.board.slice(4, 8)).toEqual([8, 0, 0, 0]);
    expect(up.score).toBe(12);
    expect(up.moved).toBe(true);
    expect(slideBoard([2, 4, 8, 16, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0], 'left').moved).toBe(false);
  });
});

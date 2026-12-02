import { describe, expect, it } from 'vitest';
import { findPath } from './logic';

describe('二角取りの経路', () => {
  it('直線、1回の曲がり、2回の曲がりで結べる', () => {
    const straight = [
      [0, 0, 0, 0, 0],
      [0, 1, 0, 0, 1],
      [0, 0, 0, 0, 0],
    ];
    expect(findPath(straight, [1, 1], [1, 4])?.length).toBeGreaterThan(1);
    const corner = [
      [0, 0, 0, 0],
      [0, 2, 0, 0],
      [0, 0, 0, 2],
      [0, 0, 0, 0],
    ];
    expect(findPath(corner, [1, 1], [2, 3])).not.toBeNull();
    const twice = [
      [0, 0, 0, 0, 0],
      [0, 3, 9, 9, 0],
      [0, 9, 9, 9, 0],
      [0, 9, 9, 9, 3],
      [0, 0, 0, 0, 0],
    ];
    expect(findPath(twice, [1, 1], [3, 4])).not.toBeNull();
  });

  it('四方を塞がれた牌は外へ出られない', () => {
    const blocked = [
      [0, 0, 0, 0, 0, 0],
      [0, 9, 9, 9, 0, 0],
      [0, 9, 4, 9, 0, 4],
      [0, 9, 9, 9, 0, 0],
      [0, 0, 0, 0, 0, 0],
    ];
    expect(findPath(blocked, [2, 2], [2, 5])).toBeNull();
    expect(findPath(blocked, [2, 2], [2, 2])).toBeNull();
  });
});

import { describe, expect, it } from 'vitest';
import { HOME, SAFE, START, TRACK, commitMove, createLudo, legalTokens } from './logic';

describe('ルドーのコース', () => {
  it('共有路は52マスで重ならず、ホームと星が盤内にある', () => {
    expect(TRACK).toHaveLength(52);
    expect(new Set(TRACK.map(([row, col]) => `${row},${col}`)).size).toBe(52);
    for (const [row, col] of TRACK) {
      expect(row).toBeGreaterThanOrEqual(0);
      expect(col).toBeGreaterThanOrEqual(0);
      expect(row).toBeLessThan(15);
      expect(col).toBeLessThan(15);
    }
    const trackKeys = new Set(TRACK.map(([row, col]) => `${row},${col}`));
    for (const home of HOME) {
      expect(home).toHaveLength(5);
      for (const cell of home) expect(trackKeys.has(`${cell[0]},${cell[1]}`)).toBe(false);
    }
    for (const index of START) expect(SAFE.has(index)).toBe(true);
  });

  it('6で出撃し、星以外の相手はスタートへ戻し、ぴったりでないとゴールできない', () => {
    const state = createLudo([0]);
    state.tokens[0] = [55, -1, -1, -1];
    expect(legalTokens(state, 1)).toEqual([0]);
    expect(legalTokens(state, 2)).toEqual([]);
    const moved = commitMove(state, 0, 1);
    expect(moved.tokens[0]?.[0]).toBe(56);
    const block = createLudo([0, 2]);
    const land = (START[0] + 1) % 52;
    const yellowPos = (land - START[2] + 52) % 52;
    block.tokens[0] = [0, -1, -1, -1];
    block.tokens[2] = [yellowPos, yellowPos, -1, -1];
    expect(SAFE.has(land)).toBe(false);
    expect(legalTokens(block, 1).includes(0)).toBe(false);
  });
});

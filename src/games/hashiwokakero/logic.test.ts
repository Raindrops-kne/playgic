import { describe, expect, it } from 'vitest';
import { crosses, HASHI_STAGES, hashiConnected, hashiSolved, toggleBridge, type Bridge } from './logic';

describe('橋をかけろの連結', () => {
  it('数字どおりにつながった盤だけを完成にする', () => {
    const islands = HASHI_STAGES[0]!.islands;
    const bridges: Bridge[] = [
      [0, 1], [1, 2], [0, 3], [2, 5], [3, 4], [4, 5], [3, 6], [5, 8], [6, 7], [7, 8], [1, 4], [4, 7],
    ].map(([a, b]) => ({ a: a!, b: b!, count: 1 as const }));
    expect(hashiConnected(islands, bridges)).toBe(true);
    expect(hashiSolved(islands, bridges)).toBe(true);
    expect(hashiSolved(islands, bridges.slice(1))).toBe(false);
  });

  it('交差する橋はかけられない', () => {
    const islands = [
      { r: 0, c: 1, need: 1 },
      { r: 2, c: 1, need: 1 },
      { r: 1, c: 0, need: 1 },
      { r: 1, c: 2, need: 1 },
    ];
    const vertical: Bridge[] = [{ a: 0, b: 1, count: 1 }];
    expect(crosses(islands, vertical, 2, 3)).toBe(true);
    expect(toggleBridge(islands, vertical, 2, 3)).toBeNull();
  });
});

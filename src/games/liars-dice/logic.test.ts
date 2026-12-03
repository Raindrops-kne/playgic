import { describe, expect, it } from 'vitest';
import { bidLegal, bidStands, matchingDice } from './logic';

describe('ライアーズ・ダイスの判定', () => {
  it('個数か目を上げた宣言だけを受け、実数と比べる', () => {
    expect(bidLegal(null, { count: 1, face: 1 }, 10)).toBe(true);
    expect(bidLegal({ count: 2, face: 3 }, { count: 2, face: 3 }, 10)).toBe(false);
    expect(bidLegal({ count: 2, face: 3 }, { count: 2, face: 4 }, 10)).toBe(true);
    expect(bidLegal({ count: 2, face: 3 }, { count: 3, face: 1 }, 10)).toBe(true);
    expect(bidLegal({ count: 2, face: 3 }, { count: 11, face: 6 }, 10)).toBe(false);
    expect(matchingDice([[1, 1, 6], [1, 2]], 1)).toBe(3);
    expect(bidStands([[1, 1], [1, 2]], { count: 3, face: 1 })).toBe(true);
    expect(bidStands([[1], [2, 2]], { count: 2, face: 1 })).toBe(false);
  });
});

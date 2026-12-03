import { describe, expect, it } from 'vitest';
import { kakuroSolved, KAKURO } from './logic';

describe('カックロの盤面', () => {
  it('収録問題は合計と重複の条件を満たす', () => {
    const easy = Array(25).fill(0);
    easy[6] = 1;
    easy[7] = 3;
    easy[11] = 2;
    easy[12] = 9;
    easy[13] = 6;
    easy[17] = 4;
    easy[18] = 2;
    expect(kakuroSolved(KAKURO[0]!, easy)).toBe(true);

    const medium = Array(49).fill(0);
    medium[8] = 1;
    medium[9] = 3;
    medium[12] = 2;
    medium[13] = 1;
    medium[15] = 2;
    medium[16] = 9;
    medium[17] = 6;
    medium[19] = 1;
    medium[20] = 3;
    medium[23] = 4;
    medium[24] = 2;
    expect(kakuroSolved(KAKURO[1]!, medium)).toBe(true);
  });
});
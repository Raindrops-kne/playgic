import { describe, expect, it } from 'vitest';
import { markGuess } from './logic';

describe('マスターマインドの Hit と Blow', () => {
  it('位置が合う色を先に除き、残りで色だけを数える', () => {
    expect(markGuess([0, 0, 1, 2], [0, 1, 0, 3])).toEqual({ hit: 1, blow: 2 });
    expect(markGuess([1, 1, 1, 2], [1, 2, 3, 1])).toEqual({ hit: 1, blow: 2 });
    expect(markGuess([1, 2, 3, 4], [1, 2, 3, 4])).toEqual({ hit: 4, blow: 0 });
    expect(markGuess([1, 2, 3, 4], [4, 3, 2, 1])).toEqual({ hit: 0, blow: 4 });
  });
});

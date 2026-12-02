import { describe, expect, it } from 'vitest';
import { hasScoringDice, scoreDice } from './logic';

describe('ファーケルの役', () => {
  it('1と5、三つ揃い、個数が増えると倍になる', () => {
    expect(scoreDice([1])).toBe(100);
    expect(scoreDice([5])).toBe(50);
    expect(scoreDice([1, 5])).toBe(150);
    expect(scoreDice([1, 1, 1])).toBe(1000);
    expect(scoreDice([2, 2, 2])).toBe(200);
    expect(scoreDice([6, 6, 6])).toBe(600);
    expect(scoreDice([1, 1, 1, 1])).toBe(2000);
    expect(scoreDice([1, 1, 1, 1, 1, 1])).toBe(8000);
    expect(scoreDice([1, 1, 1, 5])).toBe(1050);
  });

  it('6個そろう特別な役', () => {
    expect(scoreDice([1, 2, 3, 4, 5, 6])).toBe(1500);
    expect(scoreDice([2, 2, 3, 3, 4, 4])).toBe(750);
    expect(scoreDice([1, 1, 2, 2, 3, 3])).toBe(750);
    expect(scoreDice([2, 2, 2, 5, 5, 5])).toBe(2500);
  });

  it('得点にならない目が混ざると無効で、役が無ければFarkle', () => {
    expect(scoreDice([2, 3, 4])).toBeNull();
    expect(scoreDice([1, 2])).toBeNull();
    expect(scoreDice([2, 2, 2, 2, 3, 3])).toBeNull();
    expect(scoreDice([])).toBeNull();
    expect(hasScoringDice([2, 3, 4, 6, 2, 3])).toBe(false);
    expect(hasScoringDice([2, 3, 4, 6, 2, 1])).toBe(true);
    expect(hasScoringDice([3, 3, 3, 2, 4, 6])).toBe(true);
  });
});

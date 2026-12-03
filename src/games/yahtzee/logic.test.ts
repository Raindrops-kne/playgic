import { describe, expect, it } from 'vitest';
import { categoryScore, totalScore, upperBonus, type YSheet } from './logic';

describe('ヤッツィーの役', () => {
  it('上段は出た目の合計', () => {
    expect(categoryScore('ones', [1, 1, 3, 4, 1])).toBe(3);
    expect(categoryScore('sixes', [6, 6, 6, 6, 2])).toBe(24);
    expect(categoryScore('fives', [1, 2, 3, 4, 6])).toBe(0);
  });

  it('スリーカードとフォーカードは5個の合計', () => {
    expect(categoryScore('three', [3, 3, 3, 1, 2])).toBe(12);
    expect(categoryScore('three', [3, 3, 1, 1, 2])).toBe(0);
    expect(categoryScore('four', [4, 4, 4, 4, 5])).toBe(21);
    expect(categoryScore('four', [4, 4, 4, 5, 5])).toBe(0);
  });

  it('フルハウスは異なる目の3と2で25点', () => {
    expect(categoryScore('full', [2, 2, 3, 3, 3])).toBe(25);
    expect(categoryScore('full', [5, 5, 5, 5, 5])).toBe(0);
    expect(categoryScore('full', [2, 2, 2, 2, 3])).toBe(0);
  });

  it('ストレートとヤッツィーとチャンス', () => {
    expect(categoryScore('small', [1, 2, 3, 4, 6])).toBe(30);
    expect(categoryScore('small', [1, 2, 3, 4, 5])).toBe(30);
    expect(categoryScore('small', [1, 2, 3, 5, 6])).toBe(0);
    expect(categoryScore('large', [1, 2, 3, 4, 5])).toBe(40);
    expect(categoryScore('large', [2, 3, 4, 5, 6])).toBe(40);
    expect(categoryScore('large', [1, 2, 3, 4, 6])).toBe(0);
    expect(categoryScore('yahtzee', [6, 6, 6, 6, 6])).toBe(50);
    expect(categoryScore('yahtzee', [6, 6, 6, 6, 5])).toBe(0);
    expect(categoryScore('chance', [1, 2, 3, 4, 6])).toBe(16);
  });

  it('上段63点以上でボーナス35点', () => {
    const sheet: YSheet = { ones: 3, twos: 6, threes: 9, fours: 12, fives: 15, sixes: 18 };
    expect(upperBonus(sheet)).toBe(35);
    expect(totalScore({ ...sheet, chance: 10 })).toBe(63 + 35 + 10);
    expect(upperBonus({ ones: 3, sixes: 18 })).toBe(0);
  });

  it('上段の基準点を渡すとボーナス判定が変わる', () => {
    const sheet: YSheet = { ones: 3, twos: 6, threes: 9, fours: 12, fives: 12 };
    expect(upperBonus(sheet, 42)).toBe(35);
    expect(upperBonus(sheet, 63)).toBe(0);
    expect(totalScore(sheet, 42)).toBe(42 + 35);
  });
});

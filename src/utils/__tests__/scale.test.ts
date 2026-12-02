import { describe, expect, it } from 'vitest';
import { evaluateScale, formatScaleNumber, formatScaleResult, personalScaleText } from '../addons/scale';

const spec = { multiplier: 2.5, resultTemplate: '結果は {value}（入力 {input}）です' };

describe('evaluateScale', () => {
  it('入力に倍率を掛け、桁を整えて文面へ入れる', () => {
    expect(evaluateScale(spec, 4)).toBe(10);
    expect(formatScaleNumber(12000)).toBe('12,000');
    expect(formatScaleNumber(-1200.5)).toBe('-1,200.5');
    expect(formatScaleResult(spec, 4)).toBe('結果は 10（入力 4）です');
  });

  it('無限大や非数は計算できない', () => {
    expect(() => evaluateScale({ multiplier: Number.POSITIVE_INFINITY }, 1)).toThrow();
    expect(() => evaluateScale(spec, Number.NaN)).toThrow();
  });
});

describe('personalScaleText', () => {
  it('指定した項目の入力があるときだけ文面を返す', () => {
    const scale = { basis: 'hours', multiplier: 60, template: '{value} 分' };
    expect(personalScaleText(scale, { hours: 2 })).toBe('120 分');
    expect(personalScaleText(scale, {})).toBeNull();
    expect(personalScaleText({ ...scale, template: '値なし' }, { hours: 2 })).toBeNull();
  });
});

import { describe, expect, it } from 'vitest';
import { comparisonBars } from '../addons/comparison';

describe('comparisonBars', () => {
  it('最大値を100%にした割合を返す', () => {
    const bars = comparisonBars([
      { label: 'A', value: 30, unit: '件' },
      { label: 'B', value: 70, unit: '件' },
      { label: 'C', value: 45, unit: '%' },
    ]);
    expect(bars.map((bar) => bar.percent)).toEqual([42.9, 100, 64.3]);
    expect(bars[0]?.valueLabel).toBe('30 件');
    expect(bars[2]?.valueLabel).toBe('45%');
  });

  it('最大が0のときは棒の長さも0', () => {
    expect(comparisonBars([{ label: 'A', value: 0 }])[0]?.percent).toBe(0);
  });
});

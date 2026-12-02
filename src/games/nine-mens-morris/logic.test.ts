import { describe, expect, it } from 'vitest';
import { ADJ, MILLS } from './logic';

describe('ナイン・メンズ・モリスの盤', () => {
  it('24交点の隣接は対称で、16本のミルが線でつながる', () => {
    expect(ADJ).toHaveLength(24);
    expect(MILLS).toHaveLength(16);
    ADJ.forEach((neighbors, index) => {
      for (const next of neighbors) expect(ADJ[next]).toContain(index);
    });
    for (const mill of MILLS) {
      expect(mill).toHaveLength(3);
      expect(ADJ[mill[0] ?? 0]).toContain(mill[1]);
      expect(ADJ[mill[1] ?? 0]).toContain(mill[2]);
    }
  });
});

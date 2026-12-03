import { describe, expect, it } from 'vitest';
import { beatPlan } from './ai-turn';

describe('beatPlan', () => {
  it('keeps normal slower than fast, both inside the table tempo', () => {
    const sum = (tempo: 'normal' | 'fast') => {
      const plan = beatPlan(tempo);
      return plan.think + plan.aim + plan.react;
    };
    expect(sum('fast')).toBeGreaterThanOrEqual(800);
    expect(sum('fast')).toBeLessThanOrEqual(1100);
    expect(sum('normal')).toBeGreaterThanOrEqual(1800);
    expect(sum('normal')).toBeLessThanOrEqual(2200);
    expect(sum('fast')).toBeLessThan(sum('normal'));
  });
});

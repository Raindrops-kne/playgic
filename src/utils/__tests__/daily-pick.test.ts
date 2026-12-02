import { describe, expect, it } from 'vitest';
import { dailyPick, hashString, isIsoDate, localDateKey, shiftIsoDate, utcDateKey } from '../addons/daily-pick';

const items = [
  { id: 'b', label: 'second' },
  { id: 'a', label: 'first' },
  { id: 'c', label: 'third' },
];

describe('dailyPick', () => {
  it('同じ日付は並び順が違っても同じ1件を返す', () => {
    const first = dailyPick(items, '2026-12-02');
    const reversed = dailyPick([...items].reverse(), '2026-12-02');
    expect(first?.id).toBe(reversed?.id);
    expect(first?.id).toBe(items.map((item) => item.id).sort()[hashString('2026-12-02') % items.length]);
  });

  it('空の配列は null、不正な日付は例外', () => {
    expect(dailyPick([], '2026-12-02')).toBeNull();
    expect(isIsoDate('2026-02-29')).toBe(false);
    expect(isIsoDate('2024-02-29')).toBe(true);
    expect(() => dailyPick(items, '2026-02-29')).toThrow();
  });

  it('UTC の日付キーは YYYY-MM-DD', () => {
    expect(utcDateKey(new Date('2026-12-02T15:00:00.000Z'))).toBe('2026-12-02');
  });

  it('ローカル日付と日付の移動', () => {
    expect(localDateKey(new Date(2026, 11, 2, 23, 30))).toBe('2026-12-02');
    expect(shiftIsoDate('2026-12-02', -1)).toBe('2026-12-01');
    expect(shiftIsoDate('2026-01-01', -1)).toBe('2025-12-31');
    expect(() => shiftIsoDate('2026-02-29', -1)).toThrow();
  });
});

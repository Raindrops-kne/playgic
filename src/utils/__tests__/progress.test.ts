import { afterEach, describe, expect, it } from 'vitest';
import { advanceStreak, markSeen, toggleFavorite } from '../addons/progress';

function installMemory(): void {
  const store = new Map<string, string>();
  const localStorage: Storage = {
    get length() {
      return store.size;
    },
    key(index: number) {
      return [...store.keys()][index] ?? null;
    },
    getItem(key: string) {
      return store.get(key) ?? null;
    },
    setItem(key: string, value: string) {
      store.set(key, String(value));
    },
    removeItem(key: string) {
      store.delete(key);
    },
    clear() {
      store.clear();
    },
  };
  Object.defineProperty(globalThis, 'localStorage', { configurable: true, value: localStorage });
}

afterEach(() => {
  Reflect.deleteProperty(globalThis, 'localStorage');
});

describe('progress', () => {
  it('閲覧済みは一度だけ足し、お気に入りは切り替える', () => {
    installMemory();
    expect(markSeen('starter_', 'alpha')).toEqual(['alpha']);
    expect(markSeen('starter_', 'alpha')).toEqual(['alpha']);
    expect(toggleFavorite('starter_', 'alpha')).toEqual(['alpha']);
    expect(toggleFavorite('starter_', 'alpha')).toEqual([]);
    expect(localStorage.getItem('starter_seen_ids')).toBe('["alpha"]');
  });

  it('連続日数は前日だけ加算する', () => {
    expect(advanceStreak(null, '2026-12-02')).toEqual({ lastDate: '2026-12-02', count: 1 });
    expect(advanceStreak({ lastDate: '2026-12-02', count: 2 }, '2026-12-02').count).toBe(2);
    expect(advanceStreak({ lastDate: '2026-12-01', count: 2 }, '2026-12-02').count).toBe(3);
    expect(advanceStreak({ lastDate: '2026-11-01', count: 4 }, '2026-12-02').count).toBe(1);
    expect(() => advanceStreak(null, '2026-02-29')).toThrow();
  });
});

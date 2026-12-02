import { isIsoDate, shiftIsoDate } from './daily-pick';
import { readStorage, writeStorage } from './storage';

export const SEEN_NAME = 'seen_ids';
export const FAVORITE_NAME = 'favorite_ids';

export interface StreakState {
  lastDate: string;
  count: number;
}

function parseIds(raw: string | null): string[] {
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return [];
    return parsed.filter((item): item is string => typeof item === 'string' && item.length > 0);
  } catch {
    return [];
  }
}

export function readIds(prefix: string, name: string): string[] {
  return parseIds(readStorage(prefix, name));
}

export function writeIds(prefix: string, name: string, ids: readonly string[]): string[] {
  const unique = [...new Set(ids.filter((id) => id.length > 0))];
  writeStorage(prefix, name, JSON.stringify(unique));
  return unique;
}

export function toggleId(prefix: string, name: string, id: string): string[] {
  const current = readIds(prefix, name);
  const next = current.includes(id) ? current.filter((item) => item !== id) : [...current, id];
  return writeIds(prefix, name, next);
}

export function markSeen(prefix: string, id: string): string[] {
  const current = readIds(prefix, SEEN_NAME);
  if (current.includes(id)) return current;
  return writeIds(prefix, SEEN_NAME, [...current, id]);
}

export function toggleFavorite(prefix: string, id: string): string[] {
  return toggleId(prefix, FAVORITE_NAME, id);
}

export function advanceStreak(previous: StreakState | null, today: string): StreakState {
  if (!isIsoDate(today)) throw new Error('日付が不正です');
  if (!previous || !isIsoDate(previous.lastDate) || !Number.isInteger(previous.count) || previous.count < 1) {
    return { lastDate: today, count: 1 };
  }
  if (previous.lastDate === today) return { lastDate: today, count: previous.count };
  if (previous.lastDate === shiftIsoDate(today, -1)) {
    return { lastDate: today, count: previous.count + 1 };
  }
  return { lastDate: today, count: 1 };
}

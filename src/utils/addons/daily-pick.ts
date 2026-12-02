const ISO_DATE = /^(\d{4})-(\d{2})-(\d{2})$/;

export interface DailyItem {
  id: string;
}

export function isIsoDate(value: string): boolean {
  const match = ISO_DATE.exec(value);
  if (!match) return false;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const date = new Date(Date.UTC(year, month - 1, day));
  return date.getUTCFullYear() === year && date.getUTCMonth() === month - 1 && date.getUTCDate() === day;
}

export function utcDateKey(date = new Date()): string {
  return date.toISOString().slice(0, 10);
}

export function localDateKey(date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function shiftIsoDate(isoDate: string, days: number): string {
  if (!isIsoDate(isoDate) || !Number.isInteger(days)) {
    throw new Error('日付が不正です');
  }
  const match = ISO_DATE.exec(isoDate);
  if (!match) throw new Error('日付が不正です');
  const date = new Date(Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3])));
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}

export function hashString(value: string): number {
  let hash = 2166136261;
  for (let index = 0; index < value.length; index += 1) {
    hash ^= value.charCodeAt(index);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

export function dailyPick<T extends DailyItem>(items: readonly T[], day: string): T | null {
  if (!isIsoDate(day)) throw new Error('日付が不正です');
  if (items.length === 0) return null;
  const ordered = [...items].sort((left, right) => left.id.localeCompare(right.id, 'en'));
  return ordered[hashString(day) % ordered.length] ?? null;
}

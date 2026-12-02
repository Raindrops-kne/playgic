export interface SiteBackup {
  version: 1;
  exportedAt: string;
  data: Record<string, unknown>;
}

export type ImportResult = { ok: true } | { ok: false; message: string };

function keyPattern(prefix: string): RegExp {
  const escaped = prefix.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  return new RegExp(`^${escaped}[a-z0-9_]+$`);
}

function memory(): Storage | null {
  if (typeof localStorage === 'undefined') return null;
  return localStorage;
}

export function storageKey(prefix: string, name: string): string {
  return `${prefix}${name}`;
}

export function readStorage(prefix: string, name: string): string | null {
  const store = memory();
  if (!store) return null;
  return store.getItem(storageKey(prefix, name));
}

export function writeStorage(prefix: string, name: string, value: string): void {
  memory()?.setItem(storageKey(prefix, name), value);
}

export function removeStorage(prefix: string, name: string): void {
  memory()?.removeItem(storageKey(prefix, name));
}

export function exportSiteData(prefix: string, exportedAt = new Date().toISOString()): SiteBackup {
  const data: Record<string, unknown> = {};
  const store = memory();
  const pattern = keyPattern(prefix);
  if (!store) return { version: 1, exportedAt, data };
  for (let index = 0; index < store.length; index += 1) {
    const key = store.key(index);
    if (!key || !pattern.test(key)) continue;
    const raw = store.getItem(key);
    if (raw === null) continue;
    try {
      data[key] = JSON.parse(raw) as unknown;
    } catch {
      data[key] = raw;
    }
  }
  return { version: 1, exportedAt, data };
}

function encodeStoredValue(value: unknown): string {
  if (typeof value === 'string') return value;
  return JSON.stringify(value);
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

export function importSiteData(prefix: string, value: unknown): ImportResult {
  if (!isRecord(value) || value.version !== 1 || !isRecord(value.data)) {
    return { ok: false, message: 'このファイルはバックアップではありません。' };
  }
  const pattern = keyPattern(prefix);
  const entries = Object.entries(value.data).filter(([key]) => pattern.test(key));
  if (entries.length === 0) {
    return { ok: false, message: '復元できるデータがファイルにありません。' };
  }
  const store = memory();
  if (!store) return { ok: false, message: 'この端末には保存できません。' };
  try {
    const existing: string[] = [];
    for (let index = 0; index < store.length; index += 1) {
      const key = store.key(index);
      if (key && pattern.test(key)) existing.push(key);
    }
    for (const key of existing) store.removeItem(key);
    for (const [key, stored] of entries) store.setItem(key, encodeStoredValue(stored));
    return { ok: true };
  } catch {
    return { ok: false, message: 'この端末には保存できません。' };
  }
}

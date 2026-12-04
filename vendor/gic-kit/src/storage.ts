export interface SiteBackup {
  version: 1;
  exportedAt: string;
  data: Record<string, unknown>;
}

export type ImportResult = { ok: true } | { ok: false; message: string };

export interface ImportOptions {
  requireVersion?: boolean;
  invalidMessage?: string;
}

const INVALID_BACKUP = 'このファイルはバックアップではありません。';
const EMPTY_BACKUP = '復元できるデータがファイルにありません。';
const UNAVAILABLE = 'この端末には保存できません。';

function keyPattern(prefix: string): RegExp {
  const escaped = prefix.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  return new RegExp(`^${escaped}[a-z0-9_]+$`);
}

function memory(): Storage | null {
  try {
    if (typeof localStorage === 'undefined') return null;
    return localStorage;
  } catch {
    return null;
  }
}

export function storageKey(prefix: string, name: string): string {
  return `${prefix}${name}`;
}

export function readStorageKey(key: string): string | null {
  try {
    return memory()?.getItem(key) ?? null;
  } catch {
    return null;
  }
}

export function writeStorageKey(key: string, value: string): void {
  try {
    memory()?.setItem(key, value);
  } catch {
    // 保存できない端末では、この表示のあいだだけ状態を変える。
  }
}

export function removeStorageKey(key: string): void {
  try {
    memory()?.removeItem(key);
  } catch {
    // 消せない端末では、画面上の入力だけを空にする。
  }
}

export function readStorage(prefix: string, name: string): string | null {
  return readStorageKey(storageKey(prefix, name));
}

export function writeStorage(prefix: string, name: string, value: string): void {
  writeStorageKey(storageKey(prefix, name), value);
}

export function removeStorage(prefix: string, name: string): void {
  removeStorageKey(storageKey(prefix, name));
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

export function importSiteData(prefix: string, value: unknown, options: ImportOptions = {}): ImportResult {
  const requireVersion = options.requireVersion ?? true;
  const invalidMessage = options.invalidMessage ?? INVALID_BACKUP;
  if (!isRecord(value) || !isRecord(value.data) || (requireVersion && value.version !== 1)) {
    return { ok: false, message: invalidMessage };
  }
  const pattern = keyPattern(prefix);
  const entries = Object.entries(value.data).filter(([key]) => pattern.test(key));
  if (entries.length === 0) {
    return { ok: false, message: EMPTY_BACKUP };
  }
  const store = memory();
  if (!store) return { ok: false, message: UNAVAILABLE };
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
    return { ok: false, message: UNAVAILABLE };
  }
}

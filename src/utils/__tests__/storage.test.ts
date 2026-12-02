import { afterEach, describe, expect, it } from 'vitest';
import { exportSiteData, importSiteData, readStorage, writeStorage } from '../addons/storage';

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

describe('storage', () => {
  it('接頭辞つきのキーだけを読み書きし、JSON で書き出して復元する', () => {
    installMemory();
    writeStorage('starter_', 'profile', JSON.stringify({ age: 30 }));
    writeStorage('starter_', 'note', 'plain');
    localStorage.setItem('other_profile', '{"age":1}');
    expect(readStorage('starter_', 'profile')).toBe('{"age":30}');

    const backup = exportSiteData('starter_', '2026-12-02T00:00:00.000Z');
    expect(backup.version).toBe(1);
    expect(backup.data).toEqual({
      starter_profile: { age: 30 },
      starter_note: 'plain',
    });
    expect(backup.data.other_profile).toBeUndefined();

    writeStorage('starter_', 'extra', 'gone');
    localStorage.removeItem('starter_note');
    expect(importSiteData('starter_', backup)).toEqual({ ok: true });
    expect(readStorage('starter_', 'profile')).toBe('{"age":30}');
    expect(readStorage('starter_', 'note')).toBe('plain');
    expect(readStorage('starter_', 'extra')).toBeNull();
    expect(localStorage.getItem('other_profile')).toBe('{"age":1}');
  });

  it('形の違うファイルは復元しない', () => {
    installMemory();
    expect(importSiteData('starter_', { version: 1, data: {} }).ok).toBe(false);
    expect(importSiteData('starter_', { version: 2, data: { starter_profile: 1 } }).ok).toBe(false);
  });
});

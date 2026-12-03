import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

class MemoryStorage {
  private readonly data = new Map<string, string>();

  get length(): number {
    return this.data.size;
  }

  key(index: number): string | null {
    return Array.from(this.data.keys())[index] ?? null;
  }

  getItem(key: string): string | null {
    return this.data.get(key) ?? null;
  }

  setItem(key: string, value: string): void {
    this.data.set(key, value);
  }

  removeItem(key: string): void {
    this.data.delete(key);
  }

  clear(): void {
    this.data.clear();
  }
}

let storage: MemoryStorage;

beforeEach(() => {
  storage = new MemoryStorage();
  vi.stubGlobal('window', { localStorage: storage });
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('clearOfflineData', () => {
  it('removes only the tenant/user scope and leaves other tenants intact', async () => {
    const { clearOfflineData } = await import('./cleanup');
    const { listLocalKeys } = await import('@/src/storage/local');

    storage.setItem('saha.musteri_a.7.cache.job.1', 'a');
    storage.setItem('saha.musteri_a.7.outbox.v1', '[]');
    storage.setItem('saha.musteri_b.8.cache.job.1', 'b');

    await clearOfflineData({ tenant: 'musteri_a', user: 7 });

    expect(storage.getItem('saha.musteri_a.7.cache.job.1')).toBeNull();
    expect(storage.getItem('saha.musteri_a.7.outbox.v1')).toBeNull();
    expect(storage.getItem('saha.musteri_b.8.cache.job.1')).toBe('b');
    expect(await listLocalKeys('saha.musteri_a.7.')).toEqual([]);
  });
});

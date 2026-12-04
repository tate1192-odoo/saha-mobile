import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { sumLocalBytes, setLocal } from './local.web';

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
}

beforeEach(() => {
  vi.stubGlobal('window', { localStorage: new MemoryStorage() });
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('sumLocalBytes', () => {
  it('sums only values under the requested prefix', async () => {
    await setLocal('saha.t.1.blob.a', '12345');
    await setLocal('saha.t.1.blob.b', '123');
    await setLocal('saha.t.1.cache.x', '1234567890');

    expect(await sumLocalBytes('saha.t.1.blob.')).toBe(8);
  });

  it('returns zero without a storage implementation', async () => {
    vi.unstubAllGlobals();
    expect(await sumLocalBytes('saha.t.1.blob.')).toBe(0);
  });
});

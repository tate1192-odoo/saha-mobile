import { beforeEach, describe, expect, it } from 'vitest';

import { ensureBlobBudget, blobStoreSize, MAX_BLOB_STORE_CHARS, saveBlob } from './blobs';
import { setOfflineScope } from './scope';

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
  (globalThis as unknown as { window: unknown }).window = {
    localStorage: new MemoryStorage(),
  };
  setOfflineScope({ tenant: 'test', user: 1 });
});

describe('blob budget', () => {
  it('allows writes under the budget and rejects over it', async () => {
    await expect(ensureBlobBudget(100, 100)).resolves.toBeUndefined();
    await expect(ensureBlobBudget(101, 100)).rejects.toMatchObject({
      name: 'QuotaExceededError',
    });
  });

  it('counts the current scope and handles replacing a blob', async () => {
    await saveBlob('a', 'x'.repeat(50));
    expect(await blobStoreSize()).toBe(50);

    await saveBlob('a', 'x'.repeat(80));
    expect(await blobStoreSize()).toBe(80);
  });

  it('keeps room under the web localStorage budget', () => {
    expect(MAX_BLOB_STORE_CHARS).toBeLessThan(5_000_000);
  });
});

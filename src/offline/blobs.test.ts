import { beforeEach, describe, expect, it } from 'vitest';

import { BLOB_BUDGET_CHARS as nativeBudget } from '@/src/storage/local.native';
import { BLOB_BUDGET_CHARS as webBudget } from '@/src/storage/local.web';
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

  it('uses a smaller web budget and a larger native budget', async () => {
    expect(webBudget).toBe(4_000_000);
    expect(nativeBudget).toBe(200_000_000);
    expect(MAX_BLOB_STORE_CHARS).toBe(webBudget);

    await expect(ensureBlobBudget(100, nativeBudget)).resolves.toBeUndefined();
    await expect(ensureBlobBudget(webBudget + 1, webBudget)).rejects.toMatchObject(
      { name: 'QuotaExceededError' },
    );
  });
});

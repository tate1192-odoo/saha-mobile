import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('@/src/offline/network', () => ({
  isOnline: async () => false,
}));

import type { FormDetail, FormPhoto } from '@/src/api/types';
import { readBlob } from './blobs';
import { cacheForm } from './cache';
import { getOutbox } from './outbox';
import { setOfflineScope } from './scope';
import { offlineApi } from './api';

class QuotaStorage {
  protected readonly data = new Map<string, string>();
  failOn: string | null = null;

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
    if (this.failOn && key.includes(this.failOn)) {
      const error = new Error('Quota exceeded');
      error.name = 'QuotaExceededError';
      throw error;
    }
    this.data.set(key, value);
  }

  removeItem(key: string): void {
    this.data.delete(key);
  }
}

let storage: QuotaStorage;

function seedForm(photoCount = 0): FormDetail {
  return {
    id: 55,
    name: 'FOF-00055',
    status: 'new',
    service_type: 'pest',
    customer_name: 'Müşteri',
    signed: false,
    write_date: new Date().toISOString(),
    subject: 'Test',
    fields: {},
    schema: { service_type: 'pest', version: 1, sections: [] },
    signatures: { customer: { signed: false }, staff: { signed: false } },
    photos: Array.from({ length: photoCount }, (_, index) => ({
      id: `existing-${index}`,
      name: `Fotoğraf ${index}`,
      created_at: new Date().toISOString(),
    })),
  };
}

function photo(id = 'photo-1'): FormPhoto {
  return {
    id,
    name: 'Fotoğraf',
    data_url: `data:image/jpeg;base64,${'a'.repeat(200)}`,
    mime: 'image/jpeg',
    bytes: 150,
    created_at: new Date().toISOString(),
  };
}

beforeEach(async () => {
  storage = new QuotaStorage();
  vi.stubGlobal('window', { localStorage: storage });
  setOfflineScope({ tenant: 'test', user: 1 });
  await cacheForm(seedForm());
});

afterEach(() => {
  setOfflineScope(null);
  vi.unstubAllGlobals();
});

describe('offline photo storage', () => {
  it('keeps only metadata in the outbox and cache, bytes in a blob', async () => {
    const updated = await offlineApi.addFormPhoto(55, photo());
    const operations = await getOutbox();
    const operation = operations.find((item) => item.type === 'form.photo');

    expect(operation?.type).toBe('form.photo');
    if (operation?.type === 'form.photo') {
      expect(operation.photo.data_url).toBeUndefined();
      expect(operation.photo.bytes).toBe(150);
    }
    expect(updated.photos?.[0].data_url).toBeUndefined();
    expect(await readBlob('photo-1')).toContain('data:image/jpeg;base64,');
  });

  it('rolls back the outbox and blob when the cache write hits the quota', async () => {
    storage.failOn = 'cache.form.55';

    await expect(offlineApi.addFormPhoto(55, photo())).rejects.toThrow(
      /depolama alanı dolu/i,
    );

    expect(await getOutbox()).toHaveLength(0);
    expect(await readBlob('photo-1')).toBeNull();
  });

  it('refuses more than the per-form photo cap', async () => {
    await cacheForm(seedForm(6));

    await expect(offlineApi.addFormPhoto(55, photo())).rejects.toThrow(
      /en fazla 6 fotoğraf/,
    );
    expect(await getOutbox()).toHaveLength(0);
  });
});

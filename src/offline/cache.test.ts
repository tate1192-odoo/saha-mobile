import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import type { FormDetail } from '@/src/api/types';
import { readCache, writeCache, cacheForm } from './cache';
import { cacheKeys } from './keys';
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

function formWithPhoto(): FormDetail {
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
    photos: [
      {
        id: 'photo-1',
        name: 'Fotoğraf',
        data_url: 'data:image/jpeg;base64,abc',
        created_at: new Date().toISOString(),
      },
    ],
  };
}

beforeEach(() => {
  vi.stubGlobal('window', { localStorage: new MemoryStorage() });
  setOfflineScope({ tenant: 'test', user: 1 });
});

afterEach(() => {
  setOfflineScope(null);
  vi.unstubAllGlobals();
});

describe('form cache without photo bytes', () => {
  it('keeps only photo metadata in detail and drops photos from lists', async () => {
    await writeCache(cacheKeys.forms('all'), []);
    await cacheForm(formWithPhoto());

    const detail = await readCache<FormDetail>(cacheKeys.form(55));
    expect(detail?.photos?.[0].id).toBe('photo-1');
    expect(detail?.photos?.[0].data_url).toBeUndefined();

    const list = await readCache<FormDetail[]>(cacheKeys.forms('all'));
    expect(list).toHaveLength(1);
    expect(list?.[0].photos).toBeUndefined();
  });
});

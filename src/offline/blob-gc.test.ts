import { beforeEach, describe, expect, it } from 'vitest';

import type { FormDetail } from '@/src/api/types';
import { releaseFormBlobs, sweepOrphanBlobs } from './blob-gc';
import { readBlob, saveBlob } from './blobs';
import { cacheForm } from './cache';
import { enqueueOperation } from './outbox';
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

function formWithPhotos(
  photoIds: string[],
  status: FormDetail['status'] = 'done',
): FormDetail {
  return {
    id: 55,
    name: 'FOF-00055',
    status,
    service_type: 'pest',
    customer_name: 'Müşteri',
    signed: true,
    write_date: new Date().toISOString(),
    subject: 'Test',
    fields: {},
    schema: { service_type: 'pest', version: 1, sections: [] },
    signatures: { customer: { signed: true }, staff: { signed: true } },
    photos: photoIds.map((id) => ({
      id,
      name: id,
      created_at: new Date().toISOString(),
    })),
  };
}

async function queuePhoto(photoId: string, formId = 55): Promise<void> {
  await enqueueOperation({
    id: `op-${photoId}`,
    type: 'form.photo',
    formId,
    photo: {
      id: photoId,
      name: photoId,
      created_at: new Date().toISOString(),
    },
    createdAt: new Date().toISOString(),
  });
}

beforeEach(() => {
  (globalThis as unknown as { window: unknown }).window = {
    localStorage: new MemoryStorage(),
  };
  setOfflineScope({ tenant: 'test', user: 1 });
});

describe('blob lifecycle', () => {
  it('sweeps blobs that no outbox operation or cached form references', async () => {
    await saveBlob('cached', 'data:image/jpeg;base64,a');
    await saveBlob('queued', 'data:image/jpeg;base64,b');
    await saveBlob('orphan', 'data:image/jpeg;base64,c');

    await cacheForm(formWithPhotos(['cached']));
    await queuePhoto('queued');

    expect(await sweepOrphanBlobs()).toBe(1);
    expect(await readBlob('cached')).not.toBeNull();
    expect(await readBlob('queued')).not.toBeNull();
    expect(await readBlob('orphan')).toBeNull();
  });

  it('releases a closed form photos but keeps queued ones', async () => {
    await saveBlob('cached', 'data:image/jpeg;base64,a');
    await saveBlob('queued', 'data:image/jpeg;base64,b');
    await cacheForm(formWithPhotos(['cached', 'queued']));
    await queuePhoto('queued');

    await releaseFormBlobs(55);

    expect(await readBlob('cached')).toBeNull();
    expect(await readBlob('queued')).not.toBeNull();
  });
});

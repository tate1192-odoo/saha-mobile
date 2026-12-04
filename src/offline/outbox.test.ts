import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('@/src/storage/local', () => {
  const store = new Map<string, string>();
  return {
    BLOB_BUDGET_CHARS: 4_000_000,
    getLocal: async (key: string) => store.get(key) ?? null,
    setLocal: async (key: string, value: string) => {
      store.set(key, value);
    },
    removeLocal: async (key: string) => {
      store.delete(key);
    },
    listLocalKeys: async (prefix: string) =>
      Array.from(store.keys()).filter((key) => key.startsWith(prefix)),
    sumLocalBytes: async (prefix: string) =>
      Array.from(store.entries())
        .filter(([key]) => key.startsWith(prefix))
        .reduce((total, [, value]) => total + value.length, 0),
  };
});

vi.mock('./keys', () => ({
  outboxKey: () => 'test.outbox',
  blobKey: (id: string) => `test.blob.${id}`,
}));

vi.mock('./scope', () => ({
  getOfflineScope: () => ({ tenant: 'test', user: 1 }),
  scopePrefix: () => 'test.',
}));

import { readBlob, saveBlob } from './blobs';
import {
  clearFailedOperations,
  clearOutbox,
  createOperationId,
  enqueueOperation,
  getOutbox,
  markOperationFailed,
  removeOperation,
  retryFailedOperations,
} from './outbox';

function jobOperation(id: string, jobId: number) {
  return {
    id,
    type: 'job.status' as const,
    jobId,
    action: 'start' as const,
    createdAt: new Date().toISOString(),
  };
}

describe('offline outbox', () => {
  beforeEach(async () => {
    await clearOutbox();
  });

  it('serializes concurrent enqueues and preserves order', async () => {
    await Promise.all([
      enqueueOperation(jobOperation(createOperationId(), 101)),
      enqueueOperation(jobOperation(createOperationId(), 102)),
    ]);

    const operations = await getOutbox();
    expect(operations).toHaveLength(2);
    expect(
      operations.map((operation) =>
        operation.type === 'job.status' ? operation.jobId : 0,
      ),
    ).toEqual([101, 102]);
  });

  it('removes only the requested operation', async () => {
    await enqueueOperation(jobOperation('first', 101));
    await enqueueOperation(jobOperation('second', 102));
    await removeOperation('first');

    const operations = await getOutbox();
    expect(operations.map((operation) => operation.id)).toEqual(['second']);
  });

  it('keeps the blob after a successful photo operation leaves the outbox', async () => {
    await saveBlob('photo-1', 'data:image/jpeg;base64,abc');
    await enqueueOperation({
      id: 'photo-op',
      type: 'form.photo',
      formId: 55,
      photo: {
        id: 'photo-1',
        name: 'Fotoğraf',
        created_at: new Date().toISOString(),
      },
      createdAt: new Date().toISOString(),
    });

    await removeOperation('photo-op');

    expect(await readBlob('photo-1')).toContain('data:image/jpeg');
  });

  it('deletes the photo blob when a failed photo operation is cleared', async () => {
    await saveBlob('photo-1', 'data:image/jpeg;base64,abc');
    await enqueueOperation({
      id: 'photo-op',
      type: 'form.photo',
      formId: 55,
      photo: {
        id: 'photo-1',
        name: 'Fotoğraf',
        created_at: new Date().toISOString(),
      },
      createdAt: new Date().toISOString(),
    });
    await markOperationFailed('photo-op', 'invalid');

    await clearFailedOperations();

    expect(await readBlob('photo-1')).toBeNull();
  });

  it('marks failed operations and can retry or clear them', async () => {
    await enqueueOperation(jobOperation('first', 101));
    await markOperationFailed('first', 'invalid transition');

    const [failed] = await getOutbox();
    expect(failed.failed).toBe(true);
    expect(failed.lastError).toBe('invalid transition');

    await retryFailedOperations();
    expect((await getOutbox())[0].failed).toBe(false);

    await markOperationFailed('first', 'still invalid');
    await clearFailedOperations();
    expect(await getOutbox()).toHaveLength(0);
  });
});

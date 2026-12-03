import { describe, expect, it, vi } from 'vitest';

import type { FormDetail } from '@/src/api/types';
import type { OutboxOperation } from './outbox';
import { processOperation, type SyncApi, type SyncDeps } from './sync-ops';

const form = {
  id: 55,
  status: 'new',
  photos: [{ id: 'photo-1', name: 'Fotoğraf', created_at: new Date().toISOString() }],
} as unknown as FormDetail;

const photoOperation: OutboxOperation = {
  id: 'op-1',
  type: 'form.photo',
  formId: 55,
  photo: {
    id: 'photo-1',
    name: 'Fotoğraf',
    bytes: 100,
    created_at: new Date().toISOString(),
  },
  createdAt: new Date().toISOString(),
};

function makeDeps(overrides: Partial<SyncDeps> = {}): SyncDeps {
  return {
    api: {
      updateJobStatus: vi.fn(),
      saveJobLocation: vi.fn(),
      saveForm: vi.fn(),
      signForm: vi.fn(),
      addFormPhoto: vi.fn(async () => form),
      completeForm: vi.fn(),
      closeForm: vi.fn(),
    } as unknown as SyncApi,
    cacheForm: vi.fn(async () => undefined),
    cacheJob: vi.fn(async () => undefined),
    readBlob: vi.fn(async () => 'data:image/jpeg;base64,abc'),
    releaseFormBlobs: vi.fn(async () => undefined),
    warn: vi.fn(),
    ...overrides,
  };
}

describe('sync operations', () => {
  it('reads the blob, uploads the photo and keeps the operation successful', async () => {
    const deps = makeDeps();

    await expect(processOperation(photoOperation, deps)).resolves.toBeUndefined();

    expect(deps.api.addFormPhoto).toHaveBeenCalledWith(55, {
      ...photoOperation.photo,
      data_url: 'data:image/jpeg;base64,abc',
    });
    expect(deps.cacheForm).toHaveBeenCalledWith(form);
  });

  it('does not fail an uploaded photo when the cache is full', async () => {
    const deps = makeDeps({
      cacheForm: vi.fn(async () => {
        const error = new Error('QuotaExceededError');
        error.name = 'QuotaExceededError';
        throw error;
      }),
    });

    await expect(processOperation(photoOperation, deps)).resolves.toBeUndefined();
    expect(deps.warn).toHaveBeenCalled();
  });

  it('still propagates upload errors so the outbox can retry or fail them', async () => {
    const deps = makeDeps();
    (
      deps.api.addFormPhoto as unknown as {
        mockRejectedValue: (error: Error) => void;
      }
    ).mockRejectedValue(new Error('Sunucu reddetti.'));

    await expect(processOperation(photoOperation, deps)).rejects.toThrow(
      /Sunucu reddetti/,
    );
  });

  it('releases the form blobs after a successful close', async () => {
    const deps = makeDeps();
    (
      deps.api.closeForm as unknown as {
        mockResolvedValue: (value: unknown) => void;
      }
    ).mockResolvedValue({ ...form, status: 'done' });

    await processOperation(
      {
        id: 'close-1',
        type: 'form.close',
        formId: 55,
        createdAt: new Date().toISOString(),
      },
      deps,
    );

    expect(deps.releaseFormBlobs).toHaveBeenCalledWith(55);
  });

  it('keeps blobs when the close response cannot be cached', async () => {
    const deps = makeDeps({
      cacheForm: vi.fn(async () => {
        throw new Error('quota');
      }),
    });
    (
      deps.api.closeForm as unknown as {
        mockResolvedValue: (value: unknown) => void;
      }
    ).mockResolvedValue({ ...form, status: 'done' });

    await processOperation(
      {
        id: 'close-1',
        type: 'form.close',
        formId: 55,
        createdAt: new Date().toISOString(),
      },
      deps,
    );

    expect(deps.releaseFormBlobs).not.toHaveBeenCalled();
  });

  it('swallows cache errors after a successful job status update', async () => {
    const deps = makeDeps({
      cacheJob: vi.fn(async () => {
        throw new Error('quota');
      }),
    });
    (
      deps.api.updateJobStatus as unknown as {
        mockResolvedValue: (value: unknown) => void;
      }
    ).mockResolvedValue({ id: 101, status: 'progress' });

    await expect(
      processOperation(
        {
          id: 'job-1',
          type: 'job.status',
          jobId: 101,
          action: 'start',
          createdAt: new Date().toISOString(),
        },
        deps,
      ),
    ).resolves.toBeUndefined();
  });
});

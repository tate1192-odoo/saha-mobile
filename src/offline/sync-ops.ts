import { rawApi } from '@/src/api/raw';
import { releaseFormBlobs } from './blob-gc';
import { readBlob } from './blobs';
import { cacheForm, cacheJob } from './cache';
import type { OutboxOperation } from './outbox';

export interface SyncApi {
  updateJobStatus: typeof rawApi.updateJobStatus;
  saveJobLocation: typeof rawApi.saveJobLocation;
  saveForm: typeof rawApi.saveForm;
  signForm: typeof rawApi.signForm;
  addFormPhoto: typeof rawApi.addFormPhoto;
  completeForm: typeof rawApi.completeForm;
  closeForm: typeof rawApi.closeForm;
}

export interface SyncDeps {
  api: SyncApi;
  cacheForm: typeof cacheForm;
  cacheJob: typeof cacheJob;
  readBlob: typeof readBlob;
  releaseFormBlobs: typeof releaseFormBlobs;
  warn?: (message: string, error: unknown) => void;
}

const defaultDeps: SyncDeps = {
  api: rawApi,
  cacheForm,
  cacheJob,
  readBlob,
  releaseFormBlobs,
  warn: (message, error) => console.warn(message, error),
};

/**
 * A server write that succeeded must not become a "failed" outbox operation
 * just because the local cache is full. Cache writes after success are
 * best-effort; React Query invalidation refreshes the screen.
 */
async function safeCache(
  task: () => Promise<void>,
  warn: SyncDeps['warn'],
): Promise<boolean> {
  try {
    await task();
    return true;
  } catch (error) {
    warn?.('[offline] cache write failed after sync', error);
    return false;
  }
}

export async function processOperation(
  operation: OutboxOperation,
  deps: SyncDeps = defaultDeps,
): Promise<void> {
  if (operation.type === 'job.status') {
    const job = await deps.api.updateJobStatus(operation.jobId, operation.action);
    await safeCache(() => deps.cacheJob(job), deps.warn);
    return;
  }

  if (operation.type === 'job.location') {
    const job = await deps.api.saveJobLocation(
      operation.jobId,
      operation.location,
    );
    await safeCache(() => deps.cacheJob(job), deps.warn);
    return;
  }

  if (operation.type === 'form.save') {
    const form = await deps.api.saveForm(operation.formId, operation.fields);
    await safeCache(() => deps.cacheForm(form), deps.warn);
    return;
  }

  if (operation.type === 'form.sign') {
    const form = await deps.api.signForm(
      operation.formId,
      operation.signType,
      operation.name,
      operation.image,
    );
    await safeCache(() => deps.cacheForm(form), deps.warn);
    return;
  }

  if (operation.type === 'form.photo') {
    const dataUrl = await deps.readBlob(operation.photo.id);
    const form = await deps.api.addFormPhoto(
      operation.formId,
      dataUrl ? { ...operation.photo, data_url: dataUrl } : operation.photo,
    );
    // Keep the blob: the cached form only references it, so the photo still
    // renders after the operation leaves the outbox.
    await safeCache(() => deps.cacheForm(form), deps.warn);
    return;
  }

  if (operation.type === 'form.complete') {
    const form = await deps.api.completeForm(operation.formId);
    await safeCache(() => deps.cacheForm(form), deps.warn);
    return;
  }

  if (operation.type === 'form.close') {
    const form = await deps.api.closeForm(operation.formId);
    const cached = await safeCache(() => deps.cacheForm(form), deps.warn);
    if (cached) {
      await deps.releaseFormBlobs(operation.formId).catch(() => undefined);
    }
  }
}

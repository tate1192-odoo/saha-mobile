import type { FormDetail } from '@/src/api/types';
import { listLocalKeys, removeLocal } from '@/src/storage/local';
import { readCache } from './cache';
import { cacheKeys } from './keys';
import { deleteBlob } from './blobs';
import { getOutbox, type OutboxOperation } from './outbox';
import { scopePrefix } from './scope';

function pendingPhotoIds(operations: OutboxOperation[]): Set<string> {
  return new Set(
    operations
      .filter((operation) => operation.type === 'form.photo')
      .map((operation) => operation.photo.id),
  );
}

/**
 * Frees the photos of a closed form. Blobs still referenced by a queued photo
 * operation are kept until that operation is sent.
 */
export async function releaseFormBlobs(formId: number): Promise<void> {
  const form = await readCache<FormDetail>(cacheKeys.form(formId));
  if (!form?.photos?.length) return;

  const pending = pendingPhotoIds(await getOutbox());
  await Promise.all(
    form.photos
      .filter((photo) => !pending.has(photo.id))
      .map((photo) => deleteBlob(photo.id).catch(() => undefined)),
  );
}

async function collectReferencedBlobIds(): Promise<Set<string>> {
  const referenced = pendingPhotoIds(await getOutbox());

  const formKeys = await listLocalKeys(`${scopePrefix()}cache.form.`);
  for (const key of formKeys) {
    const form = await readCache<FormDetail>(key);
    form?.photos?.forEach((photo) => referenced.add(photo.id));
  }

  // The list cache normally has no photos, but read it defensively.
  const listKeys = await listLocalKeys(`${scopePrefix()}cache.forms.`);
  for (const key of listKeys) {
    const forms = await readCache<FormDetail[]>(key);
    forms?.forEach((form) =>
      form.photos?.forEach((photo) => referenced.add(photo.id)),
    );
  }

  return referenced;
}

/**
 * Startup cleanup: drop blobs that no outbox operation or cached form points
 * to. Returns the number of removed blobs.
 */
export async function sweepOrphanBlobs(): Promise<number> {
  const prefix = `${scopePrefix()}blob.`;
  const keys = await listLocalKeys(prefix);
  if (keys.length === 0) return 0;

  const referenced = await collectReferencedBlobIds();
  let removed = 0;

  for (const key of keys) {
    const id = key.slice(prefix.length);
    if (referenced.has(id)) continue;
    await removeLocal(key);
    removed += 1;
  }

  return removed;
}

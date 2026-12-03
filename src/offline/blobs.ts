import { getLocal, listLocalKeys, removeLocal, setLocal } from '@/src/storage/local';
import { blobKey } from './keys';
import { scopePrefix } from './scope';

/**
 * Soft budget for the current tenant/user. Web localStorage is ~5M chars;
 * leave room for cache metadata and the outbox. Native storage is larger, but
 * the same cap keeps the lifecycle predictable across platforms.
 */
export const MAX_BLOB_STORE_CHARS = 4_000_000;

const STORAGE_FULL_MESSAGE =
  'Cihaz depolama alanı dolu. Eski fotoğrafları silip tekrar deneyin.';

function storageFull(): Error {
  const error = new Error(STORAGE_FULL_MESSAGE);
  error.name = 'QuotaExceededError';
  return error;
}

export async function blobStoreSize(): Promise<number> {
  const keys = await listLocalKeys(`${scopePrefix()}blob.`);
  let total = 0;

  for (const key of keys) {
    total += (await getLocal(key))?.length ?? 0;
  }

  return total;
}

/**
 * Throws a quota-shaped error before a write that would exceed the budget.
 * `additionalChars` may be negative when an existing blob is replaced.
 */
export async function ensureBlobBudget(
  additionalChars: number,
  max = MAX_BLOB_STORE_CHARS,
): Promise<void> {
  if (additionalChars <= 0) return;

  const total = await blobStoreSize();
  if (total + additionalChars > max) throw storageFull();
}

/**
 * Media bytes are stored under their own key so the outbox and form cache only
 * carry small metadata records. Keys are tenant/user scoped and removed by
 * `clearOfflineData` on logout or the blob sweep.
 */
export async function saveBlob(id: string, dataUrl: string): Promise<void> {
  const key = blobKey(id);
  const previous = (await getLocal(key))?.length ?? 0;
  await ensureBlobBudget(dataUrl.length - previous);
  await setLocal(key, dataUrl);
}

export async function readBlob(id: string): Promise<string | null> {
  return getLocal(blobKey(id));
}

export async function deleteBlob(id: string): Promise<void> {
  await removeLocal(blobKey(id));
}

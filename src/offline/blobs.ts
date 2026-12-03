import { getLocal, removeLocal, setLocal } from '@/src/storage/local';
import { blobKey } from './keys';

/**
 * Media bytes are stored under their own key so the outbox and form cache only
 * carry small metadata records. Keys are tenant/user scoped and removed by
 * `clearOfflineData` on logout.
 */
export async function saveBlob(id: string, dataUrl: string): Promise<void> {
  await setLocal(blobKey(id), dataUrl);
}

export async function readBlob(id: string): Promise<string | null> {
  return getLocal(blobKey(id));
}

export async function deleteBlob(id: string): Promise<void> {
  await removeLocal(blobKey(id));
}

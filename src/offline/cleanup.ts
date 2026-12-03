import { removeLocal, listLocalKeys } from '@/src/storage/local';
import { OfflineScope, scopePrefix } from './scope';

export async function clearOfflineData(scope: OfflineScope): Promise<void> {
  const prefix = scopePrefix(scope);
  const keys = await listLocalKeys(prefix);
  await Promise.all(keys.map((key) => removeLocal(key)));
}

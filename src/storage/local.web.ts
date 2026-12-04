/** Web localStorage is ~5M characters; leave headroom for cache/outbox. */
export const BLOB_BUDGET_CHARS = 4_000_000;

function storage(): Storage | null {
  if (typeof window === 'undefined') return null;
  return window.localStorage;
}

export async function getLocal(key: string): Promise<string | null> {
  return storage()?.getItem(key) ?? null;
}

export async function setLocal(key: string, value: string): Promise<void> {
  storage()?.setItem(key, value);
}

export async function removeLocal(key: string): Promise<void> {
  storage()?.removeItem(key);
}
export async function listLocalKeys(prefix: string): Promise<string[]> {
  const store = storage();
  if (!store) return [];
  const keys: string[] = [];
  for (let index = 0; index < store.length; index += 1) {
    const key = store.key(index);
    if (key?.startsWith(prefix)) keys.push(key);
  }
  return keys;
}

/** Sums stored value lengths without leaving the storage layer. */
export async function sumLocalBytes(prefix: string): Promise<number> {
  const store = storage();
  if (!store) return 0;

  let total = 0;
  for (let index = 0; index < store.length; index += 1) {
    const key = store.key(index);
    if (key?.startsWith(prefix)) {
      total += store.getItem(key)?.length ?? 0;
    }
  }
  return total;
}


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

import type { SQLiteDatabase } from 'expo-sqlite';

/** SQLite has no 5M character quota; keep a high safety cap. */
export const BLOB_BUDGET_CHARS = 200_000_000;

let dbPromise: Promise<SQLiteDatabase> | null = null;

async function getDatabase(): Promise<SQLiteDatabase> {
  if (!dbPromise) {
    dbPromise = (async () => {
      const SQLite = await import('expo-sqlite');
      const db = await SQLite.openDatabaseAsync('saha.db');
      await db.execAsync(
        'CREATE TABLE IF NOT EXISTS kv (key TEXT PRIMARY KEY NOT NULL, value TEXT NOT NULL)',
      );
      return db;
    })().catch((error) => {
      dbPromise = null;
      throw error;
    });
  }
  return dbPromise;
}

export async function getLocal(key: string): Promise<string | null> {
  const db = await getDatabase();
  const row = await db.getFirstAsync<{ value: string }>(
    'SELECT value FROM kv WHERE key = ?',
    key,
  );
  return row?.value ?? null;
}

export async function setLocal(key: string, value: string): Promise<void> {
  const db = await getDatabase();
  await db.runAsync(
    'INSERT OR REPLACE INTO kv (key, value) VALUES (?, ?)',
    key,
    value,
  );
}

export async function removeLocal(key: string): Promise<void> {
  const db = await getDatabase();
  await db.runAsync('DELETE FROM kv WHERE key = ?', key);
}
export async function listLocalKeys(prefix: string): Promise<string[]> {
  const db = await getDatabase();
  const rows = await db.getAllAsync<{ key: string }>(
    'SELECT key FROM kv WHERE substr(key, 1, ?) = ?',
    prefix.length,
    prefix,
  );
  return rows.map((row) => row.key);
}

/** SQLite sums LENGTH(value) without loading blob payloads into JS memory. */
export async function sumLocalBytes(prefix: string): Promise<number> {
  const db = await getDatabase();
  const row = await db.getFirstAsync<{ total: number }>(
    'SELECT COALESCE(SUM(LENGTH(value)), 0) AS total FROM kv WHERE substr(key, 1, ?) = ?',
    prefix.length,
    prefix,
  );
  return row?.total ?? 0;
}


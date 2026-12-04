import { describe, expect, it, vi } from 'vitest';

const database = vi.hoisted(() => ({
  execAsync: vi.fn(async () => undefined),
  getFirstAsync: vi.fn(async () => ({ total: 123 })),
  getAllAsync: vi.fn(async () => []),
  runAsync: vi.fn(async () => undefined),
}));

vi.mock('expo-sqlite', () => ({
  openDatabaseAsync: vi.fn(async () => database),
}));

import { sumLocalBytes } from './local.native';

describe('native sumLocalBytes', () => {
  it('uses SQL SUM(LENGTH(value)) instead of loading blob values', async () => {
    const total = await sumLocalBytes('saha.t.1.blob.');

    expect(total).toBe(123);
    expect(database.getFirstAsync).toHaveBeenCalledWith(
      expect.stringContaining('SUM(LENGTH(value))'),
      'saha.t.1.blob.'.length,
      'saha.t.1.blob.',
    );
  });
});

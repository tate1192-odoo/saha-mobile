import { beforeEach, describe, expect, it, vi } from 'vitest';

const location = vi.hoisted(() => ({
  requestForegroundPermissionsAsync: vi.fn(),
  getCurrentPositionAsync: vi.fn(),
  getLastKnownPositionAsync: vi.fn(),
  Accuracy: { High: 4 },
}));

vi.mock('expo-location', () => location);

import { captureCurrentLocation, LOCATION_TIMEOUT_MS } from './location';

beforeEach(() => {
  vi.clearAllMocks();
  location.requestForegroundPermissionsAsync.mockResolvedValue({ granted: true });
});

describe('captureCurrentLocation', () => {
  it('rejects when foreground permission is denied', async () => {
    location.requestForegroundPermissionsAsync.mockResolvedValue({ granted: false });
    await expect(captureCurrentLocation()).rejects.toThrow(/Konum izni/);
  });

  it('returns a serializable point for a fresh fix', async () => {
    location.getCurrentPositionAsync.mockResolvedValue({
      coords: { latitude: 41.0082, longitude: 28.9784, accuracy: 6 },
    });

    const point = await captureCurrentLocation();

    expect(point.lat).toBe(41.0082);
    expect(point.lng).toBe(28.9784);
    expect(point.accuracy).toBe(6);
    expect(new Date(point.captured_at).getTime()).not.toBeNaN();
    expect(location.getCurrentPositionAsync).toHaveBeenCalledWith({
      accuracy: 4,
    });
  });

  it('falls back to the last known position when the fresh fix fails', async () => {
    location.getCurrentPositionAsync.mockRejectedValue(new Error('timeout'));
    location.getLastKnownPositionAsync.mockResolvedValue({
      coords: { latitude: 40.9903, longitude: 29.027, accuracy: 20 },
    });

    const point = await captureCurrentLocation();

    expect(point.lat).toBe(40.9903);
    expect(location.getLastKnownPositionAsync).toHaveBeenCalledWith({
      maxAge: 300_000,
      requiredAccuracy: 250,
    });
  });

  it('fails with an actionable message when no fix is available', async () => {
    location.getCurrentPositionAsync.mockRejectedValue(new Error('timeout'));
    location.getLastKnownPositionAsync.mockResolvedValue(null);

    await expect(captureCurrentLocation()).rejects.toThrow(/Açık alanda/);
  });

  it('caps a hanging fix', () => {
    expect(LOCATION_TIMEOUT_MS).toBeLessThanOrEqual(15_000);
  });
});

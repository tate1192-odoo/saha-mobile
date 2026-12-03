import { beforeEach, describe, expect, it, vi } from 'vitest';

const location = vi.hoisted(() => ({
  requestForegroundPermissionsAsync: vi.fn(),
  getCurrentPositionAsync: vi.fn(),
  getLastKnownPositionAsync: vi.fn(),
  Accuracy: { High: 4 },
}));

vi.mock('expo-location', () => location);

import {
  captureCurrentLocation,
  LAST_KNOWN_MAX_AGE_MS,
  LOCATION_TIMEOUT_MS,
} from './location';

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
    const timestamp = Date.parse('2026-12-03T10:00:00.000Z');
    location.getCurrentPositionAsync.mockResolvedValue({
      coords: { latitude: 41.0082, longitude: 28.9784, accuracy: 6 },
      timestamp,
    });

    const point = await captureCurrentLocation();

    expect(point.lat).toBe(41.0082);
    expect(point.lng).toBe(28.9784);
    expect(point.accuracy).toBe(6);
    expect(point.source).toBe('device');
    expect(point.captured_at).toBe('2026-12-03T10:00:00.000Z');
    expect(location.getCurrentPositionAsync).toHaveBeenCalledWith({
      accuracy: 4,
    });
  });

  it('falls back to a last known position up to 30 minutes old', async () => {
    const timestamp = Date.parse('2026-12-03T09:45:00.000Z');
    location.getCurrentPositionAsync.mockRejectedValue(new Error('timeout'));
    location.getLastKnownPositionAsync.mockResolvedValue({
      coords: { latitude: 40.9903, longitude: 29.027, accuracy: 20 },
      timestamp,
    });

    const point = await captureCurrentLocation();

    expect(point.lat).toBe(40.9903);
    expect(point.source).toBe('last_known');
    expect(point.captured_at).toBe('2026-12-03T09:45:00.000Z');
    expect(location.getLastKnownPositionAsync).toHaveBeenCalledWith({
      maxAge: 30 * 60 * 1000,
      requiredAccuracy: 250,
    });
  });

  it('fails with an actionable message when no fix is available', async () => {
    location.getCurrentPositionAsync.mockRejectedValue(new Error('timeout'));
    location.getLastKnownPositionAsync.mockResolvedValue(null);

    await expect(captureCurrentLocation()).rejects.toThrow(/Açık alanda/);
  });

  it('can be cancelled while waiting for a fix', async () => {
    location.getCurrentPositionAsync.mockReturnValue(new Promise(() => undefined));
    const controller = new AbortController();

    const request = captureCurrentLocation(controller.signal);
    controller.abort();

    await expect(request).rejects.toMatchObject({ name: 'AbortError' });
    expect(location.getLastKnownPositionAsync).not.toHaveBeenCalled();
  });

  it('uses a 30-minute safety cap and fallback window', () => {
    expect(LOCATION_TIMEOUT_MS).toBe(30 * 60 * 1000);
    expect(LAST_KNOWN_MAX_AGE_MS).toBe(30 * 60 * 1000);
  });
});

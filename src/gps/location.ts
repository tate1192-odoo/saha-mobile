import * as Location from 'expo-location';

import type { GeoPoint } from '@/src/api/types';

export const LOCATION_TIMEOUT_MS = 15_000;

function withTimeout<T>(promise: Promise<T>, timeoutMs: number): Promise<T> {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(
      () => reject(new Error('Konum isteği zaman aşımına uğradı.')),
      timeoutMs,
    );

    promise.then(
      (value) => {
        clearTimeout(timer);
        resolve(value);
      },
      (error) => {
        clearTimeout(timer);
        reject(error);
      },
    );
  });
}

function toGeoPoint(position: Location.LocationObject): GeoPoint {
  return {
    lat: position.coords.latitude,
    lng: position.coords.longitude,
    accuracy: position.coords.accuracy ?? undefined,
    captured_at: new Date().toISOString(),
  };
}

/**
 * Requests foreground permission and resolves the current GPS fix. A slow
 * high-accuracy fix (common indoors) is capped at 15s and falls back to the
 * last known position so the button never spins forever.
 */
export async function captureCurrentLocation(): Promise<GeoPoint> {
  const permission = await Location.requestForegroundPermissionsAsync();
  if (!permission.granted) {
    throw new Error('Konum izni verilmedi. Ayarlardan izin verip tekrar deneyin.');
  }

  let position: Location.LocationObject | null = null;

  try {
    position = await withTimeout(
      Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.High }),
      LOCATION_TIMEOUT_MS,
    );
  } catch {
    position = await Location.getLastKnownPositionAsync({
      maxAge: 5 * 60 * 1000,
      requiredAccuracy: 250,
    });
  }

  if (!position) {
    throw new Error('Konum alınamadı. Açık alanda tekrar deneyin.');
  }

  return toGeoPoint(position);
}

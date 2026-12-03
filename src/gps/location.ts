import * as Location from 'expo-location';

import type { GeoPoint } from '@/src/api/types';

/** Field devices may need a long time for a cold fix; the user can cancel. */
export const LOCATION_TIMEOUT_MS = 30 * 60 * 1000;
/** Last known fixes older than this are not treated as a valid fallback. */
export const LAST_KNOWN_MAX_AGE_MS = 30 * 60 * 1000;

function abortError(): Error {
  const error = new Error('Konum alma iptal edildi.');
  error.name = 'AbortError';
  return error;
}

function withTimeout<T>(
  promise: Promise<T>,
  timeoutMs: number,
  signal?: AbortSignal,
): Promise<T> {
  if (signal?.aborted) return Promise.reject(abortError());

  return new Promise((resolve, reject) => {
    const timer = setTimeout(
      () => reject(new Error('Konum isteği zaman aşımına uğradı.')),
      timeoutMs,
    );
    const onAbort = () => {
      clearTimeout(timer);
      reject(abortError());
    };
    signal?.addEventListener('abort', onAbort, { once: true });

    const finish = () => {
      clearTimeout(timer);
      signal?.removeEventListener('abort', onAbort);
    };

    promise.then(
      (value) => {
        finish();
        resolve(value);
      },
      (error) => {
        finish();
        reject(error);
      },
    );
  });
}

function toGeoPoint(
  position: Location.LocationObject,
  source: GeoPoint['source'],
): GeoPoint {
  return {
    lat: position.coords.latitude,
    lng: position.coords.longitude,
    accuracy: position.coords.accuracy ?? undefined,
    captured_at: new Date(position.timestamp ?? Date.now()).toISOString(),
    source,
  };
}

/**
 * Requests foreground permission and resolves the current GPS fix. `signal`
 * lets the screen show a "Vazgeç" button; a 30-minute safety cap plus the
 * 30-minute last-known fallback keep the job usable on a weak signal.
 */
export async function captureCurrentLocation(
  signal?: AbortSignal,
): Promise<GeoPoint> {
  if (signal?.aborted) throw abortError();

  const permission = await Location.requestForegroundPermissionsAsync();
  if (!permission.granted) {
    throw new Error('Konum izni verilmedi. Ayarlardan izin verip tekrar deneyin.');
  }

  let position: Location.LocationObject | null = null;
  let source: GeoPoint['source'] = 'device';

  try {
    position = await withTimeout(
      Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.High }),
      LOCATION_TIMEOUT_MS,
      signal,
    );
  } catch (error) {
    if (signal?.aborted) throw abortError();
    source = 'last_known';
    position = await Location.getLastKnownPositionAsync({
      maxAge: LAST_KNOWN_MAX_AGE_MS,
      requiredAccuracy: 250,
    });
  }

  if (!position) {
    throw new Error('Konum alınamadı. Açık alanda tekrar deneyin.');
  }

  return toGeoPoint(position, source);
}

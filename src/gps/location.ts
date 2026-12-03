import * as Location from 'expo-location';

import type { GeoPoint } from '@/src/api/types';

/**
 * Requests foreground permission and resolves the current GPS fix. The result
 * is deliberately small and serializable so it can sit in the offline outbox.
 */
export async function captureCurrentLocation(): Promise<GeoPoint> {
  const permission = await Location.requestForegroundPermissionsAsync();
  if (!permission.granted) {
    throw new Error('Konum izni verilmedi. Ayarlardan izin verip tekrar deneyin.');
  }

  const position = await Location.getCurrentPositionAsync({
    accuracy: Location.Accuracy.High,
  });

  return {
    lat: position.coords.latitude,
    lng: position.coords.longitude,
    accuracy: position.coords.accuracy ?? undefined,
    captured_at: new Date().toISOString(),
  };
}

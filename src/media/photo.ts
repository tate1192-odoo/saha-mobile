import { Platform } from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { manipulateAsync, SaveFormat } from 'expo-image-manipulator';

import type { FormPhoto } from '@/src/api/types';

const MAX_WIDTH = 1280;
const MAX_BASE64_LENGTH = 700_000; // ~510 KB of JPEG data; keeps localStorage sane

function dataUrl(base64: string): string {
  return `data:image/jpeg;base64,${base64}`;
}

async function renderPhoto(
  uri: string,
  width: number,
  quality: number,
): Promise<{ base64: string; width: number; height: number }> {
  const result = await manipulateAsync(
    uri,
    width > 0 ? [{ resize: { width } }] : [],
    { compress: quality, format: SaveFormat.JPEG, base64: true },
  );

  if (!result.base64) throw new Error('Fotoğraf işlenemedi.');
  return { base64: result.base64, width: result.width, height: result.height };
}

/**
 * Opens the camera (or the file picker on web), resizes the shot to a
 * field-friendly size and returns a JPEG data URL.
 *
 * The caller stores the bytes in the blob store; the outbox/cache keep only
 * `storedFormPhoto(photo)` metadata. A null result means the user cancelled
 * the picker and is intentionally silent.
 */
export async function captureFormPhoto(): Promise<FormPhoto | null> {
  if (Platform.OS !== 'web') {
    const permission = await ImagePicker.requestCameraPermissionsAsync();
    if (!permission.granted) {
      throw new Error('Kamera izni verilmedi. Ayarlardan izin verip tekrar deneyin.');
    }
  }

  const result =
    Platform.OS === 'web'
      ? await ImagePicker.launchImageLibraryAsync({
          mediaTypes: ['images'],
          allowsMultipleSelection: false,
          quality: 1,
        })
      : await ImagePicker.launchCameraAsync({
          mediaTypes: ['images'],
          cameraType: ImagePicker.CameraType.back,
          quality: 1,
        });

  if (result.canceled || !result.assets?.[0]) return null;

  const asset = result.assets[0];
  let rendered = await renderPhoto(
    asset.uri,
    Math.min(asset.width ?? MAX_WIDTH, MAX_WIDTH),
    0.6,
  );

  if (rendered.base64.length > MAX_BASE64_LENGTH) {
    rendered = await renderPhoto(asset.uri, 960, 0.45);
  }

  if (rendered.base64.length > MAX_BASE64_LENGTH) {
    rendered = await renderPhoto(asset.uri, 720, 0.4);
  }

  if (rendered.base64.length > MAX_BASE64_LENGTH) {
    throw new Error('Fotoğraf çok büyük. Daha düşük çözünürlükte tekrar deneyin.');
  }

  return {
    id: `photo-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    name: `Fotoğraf ${new Date().toLocaleTimeString('tr-TR')}`,
    data_url: dataUrl(rendered.base64),
    mime: 'image/jpeg',
    bytes: Math.round(rendered.base64.length * 0.75),
    width: rendered.width,
    height: rendered.height,
    created_at: new Date().toISOString(),
  };
}

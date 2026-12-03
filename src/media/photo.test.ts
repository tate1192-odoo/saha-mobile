import { beforeEach, describe, expect, it, vi } from 'vitest';

const { manipulateAsync } = vi.hoisted(() => ({
  manipulateAsync: vi.fn(),
}));

const picker = vi.hoisted(() => ({
  requestCameraPermissionsAsync: vi.fn(),
  launchCameraAsync: vi.fn(),
  launchImageLibraryAsync: vi.fn(),
  CameraType: { back: 'back' },
}));

const platform = vi.hoisted(() => ({ OS: 'ios' }));

vi.mock('expo-image-manipulator', () => ({
  manipulateAsync,
  SaveFormat: { JPEG: 'jpeg' },
}));

vi.mock('expo-image-picker', () => picker);

vi.mock('react-native', () => ({ Platform: platform }));

import { captureFormPhoto } from './photo';

function capturedImage(width = 2000) {
  return {
    canceled: false,
    assets: [{ uri: 'file://photo.jpg', width, height: Math.round(width * 0.75) }],
  };
}

function rendered(base64Length: number, width: number) {
  return {
    base64: 'a'.repeat(base64Length),
    width,
    height: Math.round(width * 0.75),
  };
}

beforeEach(() => {
  vi.clearAllMocks();
  platform.OS = 'ios';
  picker.requestCameraPermissionsAsync.mockResolvedValue({ granted: true });
  picker.launchCameraAsync.mockResolvedValue(capturedImage());
});

describe('captureFormPhoto', () => {
  it('rejects when camera permission is denied', async () => {
    picker.requestCameraPermissionsAsync.mockResolvedValue({ granted: false });
    await expect(captureFormPhoto()).rejects.toThrow(/Kamera izni/);
  });

  it('returns null when the user cancels the picker', async () => {
    picker.launchCameraAsync.mockResolvedValue({ canceled: true, assets: null });
    await expect(captureFormPhoto()).resolves.toBeNull();
  });

  it('walks the 1280 → 960 → 720 compression ladder', async () => {
    manipulateAsync
      .mockResolvedValueOnce(rendered(800_000, 1280))
      .mockResolvedValueOnce(rendered(750_000, 960))
      .mockResolvedValueOnce(rendered(400_000, 720));

    const photo = await captureFormPhoto();

    expect(manipulateAsync).toHaveBeenCalledTimes(3);
    expect(manipulateAsync.mock.calls.map((call) => call[1])).toEqual([
      [{ resize: { width: 1280 } }],
      [{ resize: { width: 960 } }],
      [{ resize: { width: 720 } }],
    ]);
    expect(photo?.mime).toBe('image/jpeg');
    expect(photo?.bytes).toBe(300_000);
    expect(photo?.data_url?.startsWith('data:image/jpeg;base64,')).toBe(true);
  });

  it('rejects when even 720 px stays above the limit', async () => {
    manipulateAsync.mockResolvedValue(rendered(900_000, 720));
    await expect(captureFormPhoto()).rejects.toThrow(/çok büyük/);
    expect(manipulateAsync).toHaveBeenCalledTimes(3);
  });

  it('uses the file picker on web without requesting camera permission', async () => {
    platform.OS = 'web';
    picker.launchImageLibraryAsync.mockResolvedValue(capturedImage());
    manipulateAsync.mockResolvedValue(rendered(100_000, 1280));

    const photo = await captureFormPhoto();

    expect(picker.requestCameraPermissionsAsync).not.toHaveBeenCalled();
    expect(picker.launchImageLibraryAsync).toHaveBeenCalledTimes(1);
    expect(picker.launchCameraAsync).not.toHaveBeenCalled();
    expect(photo?.data_url).toContain('data:image/jpeg;base64,');
  });
});

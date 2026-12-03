import { Platform } from 'react-native';
import * as SecureStore from 'expo-secure-store';

import type { ThemeMode } from './index';

const KEY = 'saha.theme.v1';

function webStorage(): Storage | null {
  if (typeof window === 'undefined') return null;
  return window.localStorage;
}

export async function saveThemeMode(mode: ThemeMode): Promise<void> {
  if (Platform.OS === 'web') {
    webStorage()?.setItem(KEY, mode);
    return;
  }
  await SecureStore.setItemAsync(KEY, mode);
}

export async function loadThemeMode(): Promise<ThemeMode | null> {
  const raw =
    Platform.OS === 'web'
      ? (webStorage()?.getItem(KEY) ?? null)
      : await SecureStore.getItemAsync(KEY);

  if (raw === 'system' || raw === 'light' || raw === 'dark') {
    return raw;
  }
  return null;
}

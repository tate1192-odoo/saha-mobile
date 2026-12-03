import { Platform } from 'react-native';
import * as SecureStore from 'expo-secure-store';

const KEY = 'saha.session.v1';

function webStorage(): Storage | null {
  if (typeof window === 'undefined') return null;
  return window.localStorage;
}

export async function saveSession(value: string): Promise<void> {
  if (Platform.OS === 'web') {
    webStorage()?.setItem(KEY, value);
    return;
  }
  await SecureStore.setItemAsync(KEY, value);
}

export async function loadSession(): Promise<string | null> {
  if (Platform.OS === 'web') {
    return webStorage()?.getItem(KEY) ?? null;
  }
  return SecureStore.getItemAsync(KEY);
}

export async function clearSession(): Promise<void> {
  if (Platform.OS === 'web') {
    webStorage()?.removeItem(KEY);
    return;
  }
  await SecureStore.deleteItemAsync(KEY);
}

import { Alert, Platform } from 'react-native';

/**
 * `Alert.alert` is a no-op in react-native-web. Keep a single helper so web
 * previews (the main demo channel) can still surface success and error messages.
 */
export function showMessage(title: string, message: string) {
  if (Platform.OS === 'web') {
    if (typeof window !== 'undefined') {
      window.alert(`${title}\n\n${message}`);
    }
    return;
  }

  Alert.alert(title, message);
}

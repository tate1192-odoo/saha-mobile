import { createContext, PropsWithChildren, useContext, useEffect, useMemo, useState } from 'react';
import { Platform, useColorScheme } from 'react-native';
import * as SystemUI from 'expo-system-ui';

import { darkColors, lightColors, ThemeMode } from './index';
import { loadThemeMode, saveThemeMode } from './storage';

interface AppTheme {
  colors: typeof lightColors;
  scheme: 'light' | 'dark';
  isDark: boolean;
  mode: ThemeMode;
  ready: boolean;
  setMode: (mode: ThemeMode) => void;
}

const AppThemeContext = createContext<AppTheme | null>(null);

export function AppThemeProvider({ children }: PropsWithChildren) {
  const systemScheme = useColorScheme();
  const [mode, setModeState] = useState<ThemeMode>('system');
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let mounted = true;
    void loadThemeMode()
      .then((saved) => {
        if (mounted && saved) setModeState(saved);
      })
      .finally(() => {
        if (mounted) setReady(true);
      });
    return () => {
      mounted = false;
    };
  }, []);

  const scheme = mode === 'system' ? (systemScheme === 'dark' ? 'dark' : 'light') : mode;
  const colors = scheme === 'dark' ? darkColors : lightColors;

  useEffect(() => {
    if (Platform.OS !== 'web') {
      void SystemUI.setBackgroundColorAsync(colors.background);
    }
  }, [colors.background]);

  const value = useMemo<AppTheme>(
    () => ({
      colors,
      scheme,
      isDark: scheme === 'dark',
      mode,
      ready,
      setMode: (next) => {
        setModeState(next);
        void saveThemeMode(next);
      },
    }),
    [colors, mode, ready, scheme],
  );

  return <AppThemeContext.Provider value={value}>{children}</AppThemeContext.Provider>;
}

export function useTheme(): AppTheme {
  const value = useContext(AppThemeContext);
  if (!value) {
    throw new Error('useTheme must be used inside AppThemeProvider');
  }
  return value;
}

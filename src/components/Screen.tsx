import { PropsWithChildren } from 'react';
import { StyleSheet, View, ViewStyle } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AppColors, darkColors, lightColors } from '@/src/theme';
import { useTheme } from '@/src/theme/ThemeProvider';
import { OfflineBanner } from './OfflineBanner';

type Edge = 'top' | 'right' | 'bottom' | 'left';

interface Props extends PropsWithChildren {
  style?: ViewStyle;
  edges?: Edge[];
}

export function Screen({ children, style, edges = ['top', 'left', 'right'] }: Props) {
  const { isDark } = useTheme();
  const styles = isDark ? darkStyles : lightStyles;

  return (
    <SafeAreaView style={styles.safe} edges={edges}>
      <OfflineBanner />
      <View style={[styles.content, style]}>{children}</View>
    </SafeAreaView>
  );
}

const createStyles = (colors: AppColors) =>
  StyleSheet.create({
    safe: {
      flex: 1,
      backgroundColor: colors.background,
    },
    content: {
      flex: 1,
    },
  });

const lightStyles = createStyles(lightColors);
const darkStyles = createStyles(darkColors);

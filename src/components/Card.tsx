import { PropsWithChildren } from 'react';
import { Pressable, StyleSheet, View, ViewStyle } from 'react-native';

import { AppColors, darkColors, lightColors, radius, shadow, spacing } from '@/src/theme';
import { useTheme } from '@/src/theme/ThemeProvider';

interface Props extends PropsWithChildren {
  style?: ViewStyle;
  onPress?: () => void;
}

export function Card({ children, style, onPress }: Props) {
  const { colors, isDark } = useTheme();
  const styles = isDark ? darkStyles : lightStyles;

  if (onPress) {
    return (
      <Pressable
        onPress={onPress}
        android_ripple={{ color: colors.primarySoft }}
        style={({ pressed }) => [styles.card, style, pressed ? styles.pressed : null]}>
        {children}
      </Pressable>
    );
  }

  return <View style={[styles.card, style]}>{children}</View>;
}

const createStyles = (colors: AppColors) =>
  StyleSheet.create({
    card: {
      backgroundColor: colors.surface,
      borderRadius: radius.lg,
      borderWidth: 1,
      borderColor: colors.border,
      padding: spacing.lg,
      ...shadow,
      shadowColor: colors.shadow,
    },
    pressed: {
      opacity: 0.92,
    },
  });

const lightStyles = createStyles(lightColors);
const darkStyles = createStyles(darkColors);

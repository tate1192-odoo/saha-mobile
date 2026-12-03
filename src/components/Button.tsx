import {
  ActivityIndicator,
  Pressable,
  StyleProp,
  StyleSheet,
  Text,
  TextStyle,
  ViewStyle,
} from 'react-native';

import { AppColors, darkColors, lightColors, radius, spacing } from '@/src/theme';
import { useTheme } from '@/src/theme/ThemeProvider';

type Variant = 'primary' | 'secondary' | 'ghost' | 'danger';

interface Props {
  title: string;
  onPress: () => void;
  variant?: Variant;
  loading?: boolean;
  disabled?: boolean;
  style?: StyleProp<ViewStyle>;
}

function createVariantStyles(
  colors: AppColors,
): Record<Variant, { container: ViewStyle; label: TextStyle }> {
  return {
    primary: {
      container: { backgroundColor: colors.primary, borderColor: colors.primary },
      label: { color: colors.onPrimary },
    },
    secondary: {
      container: { backgroundColor: colors.primarySoft, borderColor: colors.primarySoft },
      label: { color: colors.primaryDark },
    },
    ghost: {
      container: { backgroundColor: 'transparent', borderColor: colors.border },
      label: { color: colors.text },
    },
    danger: {
      container: { backgroundColor: colors.danger, borderColor: colors.danger },
      label: { color: colors.white },
    },
  };
}

const lightVariantStyles = createVariantStyles(lightColors);
const darkVariantStyles = createVariantStyles(darkColors);

export function Button({
  title,
  onPress,
  variant = 'primary',
  loading = false,
  disabled = false,
  style,
}: Props) {
  const { colors, isDark } = useTheme();
  const variants = isDark ? darkVariantStyles : lightVariantStyles;
  const inactive = disabled || loading;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled: inactive }}
      disabled={inactive}
      onPress={onPress}
      android_ripple={{ color: '#FFFFFF22' }}
      style={({ pressed }) => [
        styles.base,
        variants[variant].container,
        style,
        pressed && !inactive ? styles.pressed : null,
        inactive ? styles.disabled : null,
      ]}>
      {loading ? (
        <ActivityIndicator
          color={variant === 'primary' || variant === 'danger' ? colors.onPrimary : colors.primary}
        />
      ) : (
        <Text style={[styles.label, variants[variant].label]}>{title}</Text>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: {
    minHeight: 46,
    borderRadius: radius.md,
    borderWidth: 1,
    paddingHorizontal: spacing.lg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  label: {
    fontSize: 15,
    fontWeight: '700',
  },
  pressed: {
    opacity: 0.85,
  },
  disabled: {
    opacity: 0.5,
  },
});

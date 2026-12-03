import { PropsWithChildren } from 'react';
import { StyleSheet, Text, TextInput, TextInputProps, View } from 'react-native';

import { AppColors, darkColors, lightColors, radius, spacing } from '@/src/theme';
import { useTheme } from '@/src/theme/ThemeProvider';

interface FieldProps extends PropsWithChildren {
  label: string;
  required?: boolean;
  help?: string;
}

export function Field({ label, required, help, children }: FieldProps) {
  const { isDark } = useTheme();
  const styles = isDark ? darkStyles : lightStyles;

  return (
    <View style={styles.field}>
      <Text style={styles.label}>
        {label}
        {required ? <Text style={styles.required}> *</Text> : null}
      </Text>
      {children}
      {help ? <Text style={styles.help}>{help}</Text> : null}
    </View>
  );
}

export function Input(props: TextInputProps) {
  const { colors, isDark } = useTheme();
  const styles = isDark ? darkStyles : lightStyles;

  return (
    <TextInput
      {...props}
      style={[styles.input, props.style]}
      placeholderTextColor={colors.muted}
      selectionColor={colors.primary}
    />
  );
}

const createStyles = (colors: AppColors) =>
  StyleSheet.create({
    field: {
      gap: spacing.sm,
    },
    label: {
      fontSize: 13,
      fontWeight: '600',
      color: colors.text,
    },
    required: {
      color: colors.dangerText,
    },
    help: {
      fontSize: 11,
      color: colors.muted,
    },
    input: {
      minHeight: 46,
      borderWidth: 1,
      borderColor: colors.border,
      backgroundColor: colors.inputBackground,
      borderRadius: radius.md,
      paddingHorizontal: spacing.md,
      paddingVertical: spacing.sm,
      fontSize: 15,
      color: colors.text,
    },
  });

const lightStyles = createStyles(lightColors);
const darkStyles = createStyles(darkColors);

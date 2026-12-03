import { StyleSheet, Text, View } from 'react-native';
import type { FormSummary } from '@/src/api/types';
import { AppColors, darkColors, lightColors, spacing } from '@/src/theme';
import { useTheme } from '@/src/theme/ThemeProvider';
import { formatRelative } from '@/src/utils/date';
import { SERVICE_TYPE } from '@/src/utils/labels';
import { FormStatusBadge } from './Badge';
import { Card } from './Card';

interface Props {
  form: FormSummary;
  onPress: () => void;
}

export function FormCard({ form, onPress }: Props) {
  const { isDark } = useTheme();
  const styles = isDark ? darkStyles : lightStyles;

  return (
    <Card onPress={onPress}>
      <View style={styles.topRow}>
        <View style={styles.typeChip}>
          <Text style={styles.typeText}>{SERVICE_TYPE[form.service_type]}</Text>
        </View>
        <FormStatusBadge status={form.status} />
      </View>

      <Text style={styles.customer}>{form.customer_name}</Text>
      <Text style={styles.name}>
        {form.name} · {form.subject}
      </Text>

      <View style={styles.bottomRow}>
        <Text style={styles.meta}>{formatRelative(form.write_date)}</Text>
        <Text style={[styles.meta, form.signed ? styles.signed : null]}>
          {form.signed ? 'İmzalı' : 'İmza bekliyor'}
        </Text>
      </View>
    </Card>
  );
}

const createStyles = (colors: AppColors) =>
  StyleSheet.create({
    topRow: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: spacing.sm,
    },
    typeChip: {
      paddingHorizontal: spacing.sm + 2,
      paddingVertical: 4,
      borderRadius: 6,
      backgroundColor: colors.surfaceAlt,
    },
    typeText: {
      fontSize: 11,
      fontWeight: '700',
      color: colors.primaryDark,
    },
    customer: {
      marginTop: spacing.md,
      fontSize: 16,
      fontWeight: '700',
      color: colors.text,
    },
    name: {
      marginTop: 2,
      fontSize: 12,
      color: colors.muted,
    },
    bottomRow: {
      marginTop: spacing.md,
      paddingTop: spacing.md,
      borderTopWidth: 1,
      borderTopColor: colors.border,
      flexDirection: 'row',
      justifyContent: 'space-between',
    },
    meta: {
      fontSize: 12,
      fontWeight: '600',
      color: colors.muted,
    },
    signed: {
      color: colors.success,
    },
  });

const lightStyles = createStyles(lightColors);
const darkStyles = createStyles(darkColors);

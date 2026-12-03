import { StyleSheet, Text, View } from 'react-native';
import type { FormStatus, JobStatus } from '@/src/api/types';
import { colors, radius, spacing } from '@/src/theme';
import { FORM_STATUS, JOB_STATUS } from '@/src/utils/labels';

type Variant = 'neutral' | 'info' | 'warning' | 'success' | 'danger' | 'primary';

const palette: Record<Variant, { background: string; foreground: string }> = {
  neutral: { background: '#F1F5F9', foreground: colors.muted },
  info: { background: colors.infoSoft, foreground: colors.info },
  warning: { background: colors.warningSoft, foreground: colors.warning },
  success: { background: colors.successSoft, foreground: colors.success },
  danger: { background: colors.dangerSoft, foreground: colors.danger },
  primary: { background: colors.primarySoft, foreground: colors.primary },
};

export function Badge({ label, variant = 'neutral' }: { label: string; variant?: Variant }) {
  const tone = palette[variant];
  return (
    <View style={[styles.badge, { backgroundColor: tone.background }]}>
      <Text style={[styles.label, { color: tone.foreground }]}>{label}</Text>
    </View>
  );
}

export function JobStatusBadge({ status }: { status: JobStatus }) {
  const meta = JOB_STATUS[status];
  return <Badge label={meta.label} variant={meta.variant} />;
}

export function FormStatusBadge({ status }: { status: FormStatus }) {
  const meta = FORM_STATUS[status];
  return <Badge label={meta.label} variant={meta.variant} />;
}

const styles = StyleSheet.create({
  badge: {
    paddingHorizontal: spacing.sm + 2,
    paddingVertical: 5,
    borderRadius: radius.pill,
    alignSelf: 'flex-start',
  },
  label: {
    fontSize: 11,
    fontWeight: '700',
  },
});

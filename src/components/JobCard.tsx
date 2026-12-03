import { StyleSheet, Text, View } from 'react-native';
import type { Job } from '@/src/api/types';
import { AppColors, darkColors, lightColors, spacing } from '@/src/theme';
import { useTheme } from '@/src/theme/ThemeProvider';
import { formatDayLabel, formatTime } from '@/src/utils/date';
import { priorityColor } from '@/src/utils/labels';
import { JobStatusBadge } from './Badge';
import { Card } from './Card';

interface Props {
  job: Job;
  onPress: () => void;
}

export function JobCard({ job, onPress }: Props) {
  const { colors, isDark } = useTheme();
  const styles = isDark ? darkStyles : lightStyles;

  return (
    <Card onPress={onPress}>
      <View style={styles.topRow}>
        <View style={[styles.priorityDot, { backgroundColor: priorityColor(job.priority, colors) }]} />
        <Text style={styles.subject} numberOfLines={2}>
          {job.subject}
        </Text>
        <JobStatusBadge status={job.status} />
      </View>

      <Text style={styles.customer}>{job.customer.name}</Text>
      <Text style={styles.address} numberOfLines={1}>
        {job.address.name} · {job.address.district}/{job.address.city}
      </Text>

      <View style={styles.bottomRow}>
        <Text style={styles.meta}>
          {formatDayLabel(job.start_date)} · {formatTime(job.start_date)}
        </Text>
        <Text style={styles.meta}>{job.team.name}</Text>
      </View>
    </Card>
  );
}

const createStyles = (colors: AppColors) =>
  StyleSheet.create({
    topRow: {
      flexDirection: 'row',
      alignItems: 'flex-start',
      gap: spacing.sm,
    },
    priorityDot: {
      width: 8,
      height: 8,
      borderRadius: 4,
      marginTop: 6,
    },
    subject: {
      flex: 1,
      fontSize: 16,
      fontWeight: '700',
      color: colors.text,
    },
    customer: {
      marginTop: spacing.md,
      fontSize: 14,
      fontWeight: '600',
      color: colors.text,
    },
    address: {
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
      gap: spacing.sm,
    },
    meta: {
      fontSize: 12,
      fontWeight: '600',
      color: colors.muted,
    },
  });

const lightStyles = createStyles(lightColors);
const darkStyles = createStyles(darkColors);

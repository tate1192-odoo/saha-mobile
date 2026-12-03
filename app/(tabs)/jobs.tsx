import { useState } from 'react';
import { router } from 'expo-router';
import { useQuery } from '@tanstack/react-query';
import {
  ActivityIndicator,
  FlatList,
  RefreshControl,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import { api } from '@/src/api/client';
import { qk } from '@/src/api/query-keys';
import type { JobFilter } from '@/src/api/types';
import { useAuthStore } from '@/src/auth/store';
import { Button } from '@/src/components/Button';
import { EmptyState } from '@/src/components/EmptyState';
import { FilterChips } from '@/src/components/FilterChips';
import { JobCard } from '@/src/components/JobCard';
import { Screen } from '@/src/components/Screen';
import { AppColors, darkColors, lightColors, spacing } from '@/src/theme';
import { useTheme } from '@/src/theme/ThemeProvider';

const FILTERS: { value: JobFilter; label: string }[] = [
  { value: 'today', label: 'Bugün' },
  { value: 'upcoming', label: 'Yaklaşan' },
  { value: 'all', label: 'Tümü' },
];

export default function JobsScreen() {
  const { colors, isDark } = useTheme();
  const styles = isDark ? darkStyles : lightStyles;

  const [filter, setFilter] = useState<JobFilter>('today');
  const user = useAuthStore((state) => state.user);
  const tenant = useAuthStore((state) => state.tenant);

  const { data, isLoading, isError, error, refetch, isRefetching } = useQuery({
    queryKey: qk.jobs(filter),
    queryFn: () => api.listJobs(filter),
  });

  const firstName = user?.name.split(' ')[0] ?? 'merhaba';

  if (isLoading) {
    return (
      <Screen>
        <View style={styles.center}>
          <ActivityIndicator color={colors.primaryDark} />
        </View>
      </Screen>
    );
  }

  if (isError) {
    return (
      <Screen>
        <View style={styles.center}>
          <EmptyState
            icon="⚠️"
            title="İşler yüklenemedi"
            message={error instanceof Error ? error.message : 'Tekrar deneyin.'}
          />
          <Button title="Yeniden dene" variant="secondary" onPress={() => void refetch()} />
        </View>
      </Screen>
    );
  }

  return (
    <Screen>
      <FlatList
        data={data ?? []}
        keyExtractor={(item) => String(item.id)}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.content}
        ItemSeparatorComponent={() => <View style={styles.separator} />}
        refreshControl={
          <RefreshControl
            refreshing={isRefetching}
            tintColor={colors.primaryDark}
            onRefresh={() => void refetch()}
          />
        }
        ListHeaderComponent={
          <View style={styles.header}>
            <Text style={styles.eyebrow}>{tenant?.name ?? 'Saha'}</Text>
            <Text style={styles.title}>Merhaba, {firstName}</Text>
            <Text style={styles.subtitle}>Bugünkü saha işlerin</Text>
            <FilterChips options={FILTERS} value={filter} onChange={setFilter} />
          </View>
        }
        ListEmptyComponent={
          <EmptyState
            icon="🗓️"
            title="İş bulunamadı"
            message="Bu filtrede gösterilecek bir iş yok."
          />
        }
        renderItem={({ item }) => (
          <JobCard
            job={item}
            onPress={() =>
              router.push({ pathname: '/job/[id]', params: { id: String(item.id) } })
            }
          />
        )}
      />
    </Screen>
  );
}

const createStyles = (colors: AppColors) => StyleSheet.create({
  content: {
    paddingHorizontal: spacing.lg,
    paddingBottom: 96,
  },
  header: {
    paddingTop: spacing.sm,
    paddingBottom: spacing.md,
    gap: spacing.xs,
  },
  eyebrow: {
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 1,
    textTransform: 'uppercase',
    color: colors.primaryDark,
  },
  title: {
    fontSize: 26,
    fontWeight: '800',
    color: colors.text,
    letterSpacing: -0.4,
  },
  subtitle: {
    fontSize: 13,
    color: colors.muted,
    marginBottom: spacing.sm,
  },
  separator: {
    height: spacing.md,
  },
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.xl,
    gap: spacing.md,
  },
});

const lightStyles = createStyles(lightColors);
const darkStyles = createStyles(darkColors);

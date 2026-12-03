import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';

import { AppColors, darkColors, lightColors, radius, spacing } from '@/src/theme';
import { useTheme } from '@/src/theme/ThemeProvider';
import { useSync } from '@/src/offline/SyncProvider';

export function OfflineBanner() {
  const { online, pending, syncing, lastError, syncNow } = useSync();
  const { isDark } = useTheme();
  const styles = isDark ? darkStyles : lightStyles;

  if (online && pending === 0 && !lastError) return null;

  const offline = !online;
  const title = offline
    ? pending > 0
      ? `Çevrimdışı · ${pending} bekleyen işlem`
      : 'Çevrimdışı'
    : syncing
      ? 'Senkronize ediliyor…'
      : lastError
        ? 'Senkronizasyon hatası'
        : `${pending} işlem senkronize edilecek`;

  return (
    <View style={[styles.banner, offline ? styles.bannerOffline : null]}>
      <View style={styles.textWrap}>
        <Text style={styles.title}>{title}</Text>
        {lastError ? (
          <Text style={styles.message} numberOfLines={1}>
            {lastError}
          </Text>
        ) : null}
      </View>

      {syncing ? (
        <ActivityIndicator size="small" color={styles.title.color} />
      ) : online ? (
        <Pressable
          accessibilityRole="button"
          onPress={syncNow}
          style={styles.action}>
          <Text style={styles.actionText}>Senkronize et</Text>
        </Pressable>
      ) : null}
    </View>
  );
}

const createStyles = (colors: AppColors) =>
  StyleSheet.create({
    banner: {
      minHeight: 36,
      paddingHorizontal: spacing.lg,
      paddingVertical: spacing.sm,
      backgroundColor: colors.primarySoft,
      borderBottomWidth: 1,
      borderBottomColor: colors.border,
      flexDirection: 'row',
      alignItems: 'center',
      gap: spacing.sm,
    },
    bannerOffline: {
      backgroundColor: colors.warningSoft,
    },
    textWrap: {
      flex: 1,
      gap: 1,
    },
    title: {
      fontSize: 12,
      fontWeight: '700',
      color: colors.text,
    },
    message: {
      fontSize: 10,
      color: colors.muted,
    },
    action: {
      paddingHorizontal: spacing.md,
      paddingVertical: 6,
      borderRadius: radius.pill,
      backgroundColor: colors.primary,
    },
    actionText: {
      fontSize: 11,
      fontWeight: '700',
      color: colors.onPrimary,
    },
  });

const lightStyles = createStyles(lightColors);
const darkStyles = createStyles(darkColors);

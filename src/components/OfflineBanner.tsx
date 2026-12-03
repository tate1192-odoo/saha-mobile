import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';

import { AppColors, darkColors, lightColors, radius, spacing } from '@/src/theme';
import { useTheme } from '@/src/theme/ThemeProvider';
import { useSync } from '@/src/offline/SyncProvider';

export function OfflineBanner() {
  const {
    online,
    pending,
    failed,
    syncing,
    lastError,
    syncNow,
    retryFailed,
    clearFailed,
  } = useSync();
  const { isDark } = useTheme();
  const styles = isDark ? darkStyles : lightStyles;

  if (online && pending === 0 && failed === 0 && !lastError) return null;

  const offline = !online;
  const title = offline
    ? `Çevrimdışı${pending > 0 ? ` · ${pending} bekleyen` : ''}${
        failed > 0 ? ` · ${failed} başarısız` : ''
      }`
    : failed > 0
      ? `${failed} işlem başarısız`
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
      ) : failed > 0 ? (
        <View style={styles.actionRow}>
          <Pressable
            accessibilityRole="button"
            onPress={retryFailed}
            style={styles.action}>
            <Text style={styles.actionText}>Tekrar dene</Text>
          </Pressable>
          <Pressable
            accessibilityRole="button"
            onPress={clearFailed}
            style={styles.secondaryAction}>
            <Text style={styles.secondaryActionText}>Temizle</Text>
          </Pressable>
        </View>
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
    actionRow: {
      flexDirection: 'row',
      gap: spacing.xs,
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
    secondaryAction: {
      paddingHorizontal: spacing.md,
      paddingVertical: 6,
      borderRadius: radius.pill,
      borderWidth: 1,
      borderColor: colors.border,
      backgroundColor: colors.surface,
    },
    secondaryActionText: {
      fontSize: 11,
      fontWeight: '700',
      color: colors.text,
    },
  });

const lightStyles = createStyles(lightColors);
const darkStyles = createStyles(darkColors);

import Constants from 'expo-constants';
import { router } from 'expo-router';
import { useQueryClient } from '@tanstack/react-query';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { Badge } from '@/src/components/Badge';
import { Button } from '@/src/components/Button';
import { Card } from '@/src/components/Card';
import { Screen } from '@/src/components/Screen';
import { useAuthStore } from '@/src/auth/store';
import { AppColors, darkColors, lightColors, radius, spacing } from '@/src/theme';
import { useTheme } from '@/src/theme/ThemeProvider';
import { confirmAction } from '@/src/utils/confirm';

export default function ProfileScreen() {
  const { colors, isDark, mode, setMode } = useTheme();
  const styles = isDark ? darkStyles : lightStyles;

  const user = useAuthStore((state) => state.user);
  const tenant = useAuthStore((state) => state.tenant);
  const capabilities = useAuthStore((state) => state.capabilities);
  const logout = useAuthStore((state) => state.logout);
  const queryClient = useQueryClient();

  const version = Constants.expoConfig?.version ?? '1.0.0';
  const initials = (user?.name ?? 'S')
    .split(' ')
    .map((part) => part[0])
    .slice(0, 2)
    .join('')
    .toUpperCase();

  function confirmLogout() {
    confirmAction('Çıkış yap', 'Oturumu kapatmak istiyor musun?', () => {
      void (async () => {
        queryClient.clear();
        await logout();
        router.replace('/login');
      })();
    });
  }

  return (
    <Screen>
      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}>
        <View style={styles.header}>
          <Text style={styles.eyebrow}>Hesap</Text>
          <Text style={styles.title}>Profil</Text>
        </View>

        <Card style={styles.profileCard}>
          <View style={styles.avatar}>
            <Text style={styles.avatarText}>{initials}</Text>
          </View>
          <View style={styles.profileInfo}>
            <Text style={styles.name}>{user?.name ?? 'Kullanıcı'}</Text>
            <Text style={styles.email}>{user?.email ?? '—'}</Text>
            <View style={styles.badgeRow}>
              <Badge label={tenant?.name ?? 'Tenant'} variant="primary" />
              <Badge label="Mock API" variant="warning" />
            </View>
          </View>
        </Card>

        <Card style={styles.section}>
          <Text style={styles.sectionTitle}>Tenant</Text>
          <View style={styles.kvRow}>
            <Text style={styles.kvLabel}>Kod</Text>
            <Text style={styles.kvValue}>{tenant?.code ?? '—'}</Text>
          </View>
          <View style={styles.kvRow}>
            <Text style={styles.kvLabel}>Ad</Text>
            <Text style={styles.kvValue}>{tenant?.name ?? '—'}</Text>
          </View>
          <View style={styles.kvRow}>
            <Text style={styles.kvLabel}>Sunucu</Text>
            <Text style={styles.kvValue} numberOfLines={1}>
              {tenant?.serverUrl ?? '—'}
            </Text>
          </View>
          <View style={styles.kvRow}>
            <Text style={styles.kvLabel}>Veritabanı</Text>
            <Text style={styles.kvValue}>{tenant?.database ?? '—'}</Text>
          </View>
        </Card>

        <Card style={styles.section}>
          <Text style={styles.sectionTitle}>Yetenekler</Text>
          <View style={styles.chipWrap}>
            {capabilities.map((capability) => (
              <View key={capability} style={styles.capability}>
                <Text style={styles.capabilityText}>{capability}</Text>
              </View>
            ))}
          </View>
        </Card>

        <Card style={styles.section}>
          <Text style={styles.sectionTitle}>Uygulama</Text>
          <View style={styles.kvRow}>
            <Text style={styles.kvLabel}>Sürüm</Text>
            <Text style={styles.kvValue}>{version}</Text>
          </View>
          <View style={styles.kvRow}>
            <Text style={styles.kvLabel}>API</Text>
            <Text style={styles.kvValue}>v1 · mock</Text>
          </View>
          <View style={styles.kvRow}>
            <Text style={styles.kvLabel}>Senkron</Text>
            <Text style={styles.kvValue}>Çevrimiçi (demo)</Text>
          </View>
        </Card>

        <Card style={styles.section}>
          <Text style={styles.sectionTitle}>Görünüm</Text>
          <View style={styles.modeRow}>
            {(
              [
                { value: 'system', label: 'Sistem' },
                { value: 'light', label: 'Açık' },
                { value: 'dark', label: 'Koyu' },
              ] as const
            ).map((option) => {
              const active = mode === option.value;
              return (
                <Pressable
                  key={option.value}
                  accessibilityRole="radio"
                  accessibilityLabel={option.label}
                  accessibilityState={{ selected: active }}
                  onPress={() => setMode(option.value)}
                  style={[styles.modeChip, active ? styles.modeChipActive : null]}>
                  <Text style={[styles.modeText, active ? styles.modeTextActive : null]}>
                    {option.label}
                  </Text>
                </Pressable>
              );
            })}
          </View>
          <Text style={styles.modeHint}>Sistem seçeneği cihazın temasını izler.</Text>
        </Card>

        <View style={styles.actions}>
          <Button
            title="Verileri yenile"
            variant="secondary"
            onPress={() => queryClient.invalidateQueries()}
          />
          <Button title="Çıkış yap" variant="danger" onPress={confirmLogout} />
        </View>

        <Text style={styles.note}>
          Bu sürüm mock API ile çalışır. Gerçek Odoo bağlantısı
          `field_operation_mobile` modülü hazır olduğunda açılacak.
        </Text>
      </ScrollView>
    </Screen>
  );
}

const createStyles = (colors: AppColors) => StyleSheet.create({
  content: {
    paddingHorizontal: spacing.lg,
    paddingBottom: 120,
    gap: spacing.md,
  },
  header: {
    paddingTop: spacing.sm,
    paddingBottom: spacing.xs,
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
  profileCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.lg,
  },
  avatar: {
    width: 64,
    height: 64,
    borderRadius: 20,
    backgroundColor: colors.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: {
    fontSize: 22,
    fontWeight: '800',
    color: colors.primaryDark,
  },
  profileInfo: {
    flex: 1,
    gap: 3,
  },
  name: {
    fontSize: 18,
    fontWeight: '800',
    color: colors.text,
  },
  email: {
    fontSize: 13,
    color: colors.muted,
  },
  badgeRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.xs,
    marginTop: spacing.xs,
  },
  section: {
    gap: spacing.sm,
  },
  sectionTitle: {
    fontSize: 15,
    fontWeight: '800',
    color: colors.text,
    marginBottom: spacing.xs,
  },
  kvRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: spacing.md,
    paddingVertical: spacing.xs,
  },
  kvLabel: {
    fontSize: 13,
    color: colors.muted,
  },
  kvValue: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.text,
    flexShrink: 1,
    textAlign: 'right',
  },
  chipWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.xs,
  },
  capability: {
    paddingHorizontal: spacing.sm,
    paddingVertical: 4,
    borderRadius: radius.sm,
    backgroundColor: colors.background,
  },
  capabilityText: {
    fontSize: 11,
    fontWeight: '600',
    color: colors.primaryDark,
  },
  modeRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  modeChip: {
    paddingHorizontal: spacing.md,
    paddingVertical: 8,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surfaceAlt,
  },
  modeChipActive: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  modeText: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.muted,
  },
  modeTextActive: {
    color: colors.onPrimary,
  },
  modeHint: {
    fontSize: 11,
    color: colors.muted,
  },
  actions: {
    gap: spacing.sm,
    marginTop: spacing.xs,
  },
  note: {
    fontSize: 11,
    lineHeight: 16,
    color: colors.muted,
    textAlign: 'center',
    paddingHorizontal: spacing.lg,
  },
});

const lightStyles = createStyles(lightColors);
const darkStyles = createStyles(darkColors);

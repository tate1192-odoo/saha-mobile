import { useState } from 'react';
import { Redirect, router } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import {
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Button } from '@/src/components/Button';
import { Field, Input } from '@/src/components/Field';
import { useAuthStore } from '@/src/auth/store';
import { DEMO_MODE } from '@/src/config';
import { AppColors, darkColors, lightColors, radius, shadow, spacing } from '@/src/theme';
import { useTheme } from '@/src/theme/ThemeProvider';

export default function LoginScreen() {
  const token = useAuthStore((state) => state.token);
  const login = useAuthStore((state) => state.login);

  const [tenantCode, setTenantCode] = useState(DEMO_MODE ? 'musteri-a' : '');
  const [email, setEmail] = useState(DEMO_MODE ? 'saha@example.com' : '');
  const [password, setPassword] = useState(DEMO_MODE ? 'demo' : '');
  const { colors, isDark } = useTheme();
  const styles = isDark ? darkStyles : lightStyles;
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (token) {
    return <Redirect href="/(tabs)/jobs" />;
  }

  async function submit(values: { tenantCode: string; email: string; password: string }) {
    setError(null);
    setLoading(true);
    try {
      await login({ ...values, deviceName: 'Demo cihaz' });
      router.replace('/(tabs)/jobs');
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Giriş yapılamadı.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <View style={styles.screen}>
      <StatusBar style="light" />

      <SafeAreaView style={styles.hero} edges={['top', 'left', 'right']}>
        <View style={styles.logo}>
          <Text style={styles.logoText}>S</Text>
        </View>
        <Text style={styles.brand}>Saha</Text>
        <Text style={styles.brandSub}>Softteknik saha operasyon</Text>
      </SafeAreaView>

      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={styles.formArea}>
        <ScrollView
          contentContainerStyle={styles.scroll}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}>
          <View style={styles.card}>
            <Text style={styles.title}>Giriş yap</Text>
            <Text style={styles.subtitle}>Şirket kodun ve hesabınla devam et.</Text>

            <Field label="Şirket kodu" required>
              <Input
                value={tenantCode}
                onChangeText={setTenantCode}
                autoCapitalize="none"
                autoCorrect={false}
                placeholder="musteri-a"
              />
            </Field>

            <Field label="E-posta" required>
              <Input
                value={email}
                onChangeText={setEmail}
                autoCapitalize="none"
                autoCorrect={false}
                keyboardType="email-address"
                placeholder="saha@example.com"
              />
            </Field>

            <Field label="Şifre" required>
              <Input
                value={password}
                onChangeText={setPassword}
                secureTextEntry
                placeholder="••••"
              />
            </Field>

            {error ? <Text style={styles.error}>{error}</Text> : null}

            <Button
              title="Giriş yap"
              onPress={() => void submit({ tenantCode, email, password })}
              loading={loading}
              style={styles.submit}
            />
            {DEMO_MODE ? (
              <Button
                title="Demo olarak gir"
                variant="secondary"
                disabled={loading}
                onPress={() =>
                  void submit({
                    tenantCode: 'musteri-a',
                    email: 'saha@example.com',
                    password: 'demo',
                  })
                }
              />
            ) : null}

            <Text style={styles.note}>
              Mock API · gerçek Odoo bağlantısı `field_operation_mobile` ile açılacak.
            </Text>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
}

const createStyles = (colors: AppColors) => StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colors.background,
  },
  hero: {
    backgroundColor: colors.primary,
    paddingHorizontal: spacing.xl,
    paddingBottom: 40,
    alignItems: 'flex-start',
  },
  logo: {
    width: 52,
    height: 52,
    borderRadius: 16,
    backgroundColor: 'rgba(255,255,255,0.16)',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: spacing.lg,
  },
  logoText: {
    color: colors.white,
    fontSize: 26,
    fontWeight: '800',
  },
  brand: {
    marginTop: spacing.lg,
    color: colors.white,
    fontSize: 34,
    fontWeight: '800',
    letterSpacing: -0.5,
  },
  brandSub: {
    marginTop: 4,
    color: 'rgba(255,255,255,0.78)',
    fontSize: 14,
  },
  formArea: {
    flex: 1,
  },
  scroll: {
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.xxl,
  },
  card: {
    marginTop: spacing.lg,
    backgroundColor: colors.surface,
    borderRadius: radius.xl,
    padding: spacing.xl,
    gap: spacing.lg,
    ...shadow,
  },
  title: {
    fontSize: 22,
    fontWeight: '800',
    color: colors.text,
  },
  subtitle: {
    fontSize: 13,
    color: colors.muted,
    marginTop: -spacing.sm,
  },
  submit: {
    marginTop: spacing.xs,
  },
  error: {
    fontSize: 13,
    color: colors.dangerText,
    backgroundColor: colors.dangerSoft,
    padding: spacing.md,
    borderRadius: radius.md,
  },
  note: {
    fontSize: 11,
    lineHeight: 16,
    color: colors.muted,
    textAlign: 'center',
  },
});

const lightStyles = createStyles(lightColors);
const darkStyles = createStyles(darkColors);

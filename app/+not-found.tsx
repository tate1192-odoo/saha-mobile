import { Link, Stack } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';
import { colors, spacing } from '@/src/theme';

export default function NotFoundScreen() {
  return (
    <>
      <Stack.Screen options={{ title: 'Bulunamadı' }} />
      <View style={styles.container}>
        <Text style={styles.title}>Sayfa bulunamadı</Text>
        <Text style={styles.message}>Aradığın ekran taşınmış veya kaldırılmış olabilir.</Text>
        <Link href="/(tabs)/jobs" style={styles.link}>
          İşlerime dön
        </Link>
      </View>
    </>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.xl,
    gap: spacing.sm,
    backgroundColor: colors.background,
  },
  title: {
    fontSize: 20,
    fontWeight: '800',
    color: colors.text,
  },
  message: {
    fontSize: 13,
    color: colors.muted,
    textAlign: 'center',
  },
  link: {
    marginTop: spacing.md,
    fontSize: 14,
    fontWeight: '700',
    color: colors.primary,
  },
});

import { Link, Stack } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';
import { AppColors, darkColors, lightColors, spacing } from '@/src/theme';
import { useTheme } from '@/src/theme/ThemeProvider';

export default function NotFoundScreen() {
  const { colors, isDark } = useTheme();
  const styles = isDark ? darkStyles : lightStyles;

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

const createStyles = (colors: AppColors) => StyleSheet.create({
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
    color: colors.primaryDark,
  },
});

const lightStyles = createStyles(lightColors);
const darkStyles = createStyles(darkColors);

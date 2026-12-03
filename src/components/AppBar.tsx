import { SymbolView } from 'expo-symbols';
import { router } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { AppColors, darkColors, lightColors } from '@/src/theme';
import { useTheme } from '@/src/theme/ThemeProvider';

interface Props {
  title: string;
  subtitle?: string;
  right?: React.ReactNode;
}

export function AppBar({ title, subtitle, right }: Props) {
  const { colors, isDark } = useTheme();
  const styles = isDark ? darkStyles : lightStyles;

  const goBack = () => {
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace('/(tabs)/jobs');
    }
  };

  return (
    <View style={styles.bar}>
      <Pressable onPress={goBack} hitSlop={12} style={styles.back}>
        <SymbolView
          name={{ ios: 'chevron.left', android: 'arrow_back', web: 'arrow_back' }}
          tintColor={colors.text}
          size={22}
        />
      </Pressable>

      <View style={styles.titleWrap}>
        <Text style={styles.title} numberOfLines={1}>
          {title}
        </Text>
        {subtitle ? (
          <Text style={styles.subtitle} numberOfLines={1}>
            {subtitle}
          </Text>
        ) : null}
      </View>

      {right ?? <View style={styles.spacer} />}
    </View>
  );
}

const createStyles = (colors: AppColors) =>
  StyleSheet.create({
    bar: {
      minHeight: 56,
      flexDirection: 'row',
      alignItems: 'center',
      paddingHorizontal: 16,
      backgroundColor: colors.background,
      gap: 8,
    },
    back: {
      width: 36,
      height: 36,
      borderRadius: 18,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: colors.surface,
      borderWidth: 1,
      borderColor: colors.border,
    },
    titleWrap: {
      flex: 1,
    },
    title: {
      fontSize: 18,
      fontWeight: '700',
      color: colors.text,
    },
    subtitle: {
      marginTop: 1,
      fontSize: 12,
      color: colors.muted,
    },
    spacer: {
      width: 36,
    },
  });

const lightStyles = createStyles(lightColors);
const darkStyles = createStyles(darkColors);

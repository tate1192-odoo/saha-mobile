import { Linking, StyleSheet, Text, View } from 'react-native';

import type { GeoPoint } from '@/src/api/types';
import { Button } from '@/src/components/Button';
import { Card } from '@/src/components/Card';
import { AppColors, darkColors, lightColors, spacing } from '@/src/theme';
import { useTheme } from '@/src/theme/ThemeProvider';
import { formatDateTime } from '@/src/utils/date';

interface Props {
  location?: GeoPoint;
  canTrack: boolean;
  loading?: boolean;
  onCapture: () => void;
  onCancel?: () => void;
}

function formatCoordinate(value: number): string {
  return value.toFixed(6);
}

export function LocationCard({
  location,
  canTrack,
  loading = false,
  onCapture,
  onCancel,
}: Props) {
  const { isDark } = useTheme();
  const styles = isDark ? darkStyles : lightStyles;

  if (!location && !canTrack) return null;

  return (
    <Card style={styles.card}>
      <Text style={styles.title}>Konum</Text>

      {location ? (
        <>
          <InfoRow label="Enlem" value={formatCoordinate(location.lat)} />
          <InfoRow label="Boylam" value={formatCoordinate(location.lng)} />
          <InfoRow
            label="Doğruluk"
            value={
              location.accuracy != null
                ? `± ${Math.round(location.accuracy)} m`
                : 'Bilinmiyor'
            }
          />
          <InfoRow label="Alınma" value={formatDateTime(location.captured_at)} />
          {location.source === 'last_known' ? (
            <InfoRow label="Kaynak" value="Son bilinen konum" />
          ) : null}

          {canTrack ? (
            <View style={styles.actions}>
              <Button
                title="Haritada aç"
                variant="ghost"
                onPress={() =>
                  void Linking.openURL(
                    `https://www.google.com/maps/search/?api=1&query=${location.lat},${location.lng}`,
                  )
                }
                style={styles.flex}
                disabled={loading}
              />
              {loading && onCancel ? (
                <Button
                  title="Vazgeç"
                  variant="ghost"
                  onPress={onCancel}
                  style={styles.flex}
                />
              ) : (
                <Button
                  title="Güncelle"
                  variant="secondary"
                  onPress={onCapture}
                  loading={loading}
                  style={styles.flex}
                />
              )}
            </View>
          ) : null}
        </>
      ) : (
        <>
          <Text style={styles.empty}>
            Bu iş için henüz konum alınmadı. Saha ekibi konumu cihazdan alabilir.
          </Text>
          {loading && onCancel ? (
            <Button title="Vazgeç" variant="ghost" onPress={onCancel} />
          ) : (
            <Button title="Konumu al" onPress={onCapture} loading={loading} />
          )}
        </>
      )}
    </Card>
  );
}

function InfoRow({ label, value }: { label: string; value: string }) {
  const { isDark } = useTheme();
  const styles = isDark ? darkStyles : lightStyles;

  return (
    <View style={styles.infoRow}>
      <Text style={styles.infoLabel}>{label}</Text>
      <Text style={styles.infoValue}>{value}</Text>
    </View>
  );
}

const createStyles = (colors: AppColors) =>
  StyleSheet.create({
    card: {
      gap: spacing.xs,
    },
    title: {
      fontSize: 15,
      fontWeight: '800',
      color: colors.text,
      marginBottom: spacing.xs,
    },
    infoRow: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      gap: spacing.md,
      paddingVertical: spacing.xs,
    },
    infoLabel: {
      fontSize: 13,
      color: colors.muted,
    },
    infoValue: {
      flexShrink: 1,
      fontSize: 13,
      fontWeight: '600',
      color: colors.text,
      textAlign: 'right',
    },
    empty: {
      fontSize: 13,
      lineHeight: 19,
      color: colors.muted,
      marginBottom: spacing.sm,
    },
    actions: {
      flexDirection: 'row',
      gap: spacing.sm,
      marginTop: spacing.sm,
    },
    flex: {
      flex: 1,
    },
  });

const lightStyles = createStyles(lightColors);
const darkStyles = createStyles(darkColors);

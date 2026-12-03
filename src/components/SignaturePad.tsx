import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Modal,
  PanResponder,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import Svg, { Path } from 'react-native-svg';

import { Button } from '@/src/components/Button';
import { AppColors, darkColors, lightColors, radius, spacing } from '@/src/theme';
import { useTheme } from '@/src/theme/ThemeProvider';
import {
  SIGNATURE_HEIGHT,
  SIGNATURE_WIDTH,
  type SignatureStroke,
  signatureToDataUrl,
} from '@/src/utils/signature-image';

interface Props {
  visible: boolean;
  title: string;
  onCancel: () => void;
  onSave: (dataUrl: string) => void;
}

function clamp(value: number): number {
  return Math.min(1, Math.max(0, value));
}

export function SignaturePad({ visible, title, onCancel, onSave }: Props) {
  const { colors, isDark } = useTheme();
  const styles = isDark ? darkStyles : lightStyles;
  const [strokes, setStrokes] = useState<SignatureStroke[]>([]);
  const sizeRef = useRef({ width: 0, height: 0 });

  useEffect(() => {
    if (visible) setStrokes([]);
  }, [visible]);

  const panResponder = useMemo(
    () =>
      PanResponder.create({
        onStartShouldSetPanResponder: () => true,
        onMoveShouldSetPanResponder: () => true,
        onPanResponderGrant: (event) => {
          const size = sizeRef.current;
          if (!size.width || !size.height) return;
          const point = {
            x: clamp(event.nativeEvent.locationX / size.width),
            y: clamp(event.nativeEvent.locationY / size.height),
          };
          setStrokes((current) => [...current, [point]]);
        },
        onPanResponderMove: (event) => {
          const size = sizeRef.current;
          if (!size.width || !size.height) return;
          const point = {
            x: clamp(event.nativeEvent.locationX / size.width),
            y: clamp(event.nativeEvent.locationY / size.height),
          };

          setStrokes((current) => {
            if (current.length === 0) return current;
            const lastStroke = current[current.length - 1];
            const previous = lastStroke[lastStroke.length - 1];
            if (
              previous &&
              Math.hypot(point.x - previous.x, point.y - previous.y) < 0.002
            ) {
              return current;
            }

            const next = current.slice();
            next[next.length - 1] = [...lastStroke, point];
            return next;
          });
        },
      }),
    [],
  );

  const hasInk = strokes.some((stroke) => stroke.length > 0);
  // Keep the preview line as thick as the rasterized PNG (~1% of the width).
  const strokeWidth = Math.max(2, (sizeRef.current.width || SIGNATURE_WIDTH) * 0.01);

  function handleSave() {
    const dataUrl = signatureToDataUrl(strokes);
    if (dataUrl) onSave(dataUrl);
  }

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onCancel}>
      <View style={styles.overlay}>
        <View style={styles.sheet}>
          <View style={styles.header}>
            <Text style={styles.title}>{title}</Text>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="İmza penceresini kapat"
              hitSlop={12}
              onPress={onCancel}>
              <Text style={styles.close}>×</Text>
            </Pressable>
          </View>

          <Text style={styles.hint}>
            Parmağınızla alana imzalayın. Kaydettiğinizde PNG olarak saklanır.
          </Text>

          <View
            style={styles.canvas}
            onLayout={(event) => {
              sizeRef.current = {
                width: event.nativeEvent.layout.width,
                height: event.nativeEvent.layout.height,
              };
            }}
            {...panResponder.panHandlers}>
            <Svg width="100%" height="100%" pointerEvents="none">
              {strokes.map((stroke, index) => {
                if (stroke.length === 0) return null;
                const d = stroke
                  .map((point, pointIndex) => {
                    const x = point.x * sizeRef.current.width;
                    const y = point.y * sizeRef.current.height;
                    return `${pointIndex === 0 ? 'M' : 'L'}${x.toFixed(1)} ${y.toFixed(1)}`;
                  })
                  .join(' ');
                return (
                  <Path
                    key={`stroke-${index}`}
                    d={d}
                    stroke="#0F172A"
                    strokeWidth={strokeWidth}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    fill="none"
                  />
                );
              })}
            </Svg>
            {hasInk ? null : (
              <Text pointerEvents="none" style={styles.placeholder}>
                İmza alanı
              </Text>
            )}
          </View>

          <View style={styles.row}>
            <Button
              title="Temizle"
              variant="ghost"
              onPress={() => setStrokes([])}
              disabled={!hasInk}
              style={styles.flex}
            />
            <Button
              title="İptal"
              variant="secondary"
              onPress={onCancel}
              style={styles.flex}
            />
          </View>
          <Button title="İmzayı kaydet" onPress={handleSave} disabled={!hasInk} />
        </View>
      </View>
    </Modal>
  );
}

const createStyles = (colors: AppColors) =>
  StyleSheet.create({
    overlay: {
      flex: 1,
      backgroundColor: colors.overlay,
      alignItems: 'center',
      justifyContent: 'center',
      padding: spacing.lg,
    },
    sheet: {
      width: '100%',
      maxWidth: 720,
      backgroundColor: colors.surface,
      borderRadius: radius.lg,
      padding: spacing.lg,
      gap: spacing.md,
    },
    header: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: spacing.md,
    },
    title: {
      flex: 1,
      fontSize: 17,
      fontWeight: '800',
      color: colors.text,
    },
    close: {
      fontSize: 26,
      lineHeight: 28,
      color: colors.muted,
    },
    hint: {
      fontSize: 12,
      color: colors.muted,
    },
    canvas: {
      aspectRatio: SIGNATURE_WIDTH / SIGNATURE_HEIGHT,
      minHeight: 150,
      borderRadius: radius.md,
      borderWidth: 1.5,
      borderColor: colors.border,
      backgroundColor: colors.white,
      overflow: 'hidden',
      justifyContent: 'center',
      alignItems: 'center',
    },
    placeholder: {
      position: 'absolute',
      fontSize: 13,
      color: '#94A3B8',
    },
    row: {
      flexDirection: 'row',
      gap: spacing.sm,
    },
    flex: {
      flex: 1,
    },
  });

const lightStyles = createStyles(lightColors);
const darkStyles = createStyles(darkColors);

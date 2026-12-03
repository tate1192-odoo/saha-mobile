import { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Image,
  Modal,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import type { FormPhoto } from '@/src/api/types';
import { Button } from '@/src/components/Button';
import { Card } from '@/src/components/Card';
import { MAX_FORM_PHOTOS } from '@/src/media/limits';
import { readBlob } from '@/src/offline/blobs';
import { AppColors, darkColors, lightColors, radius, spacing } from '@/src/theme';
import { useTheme } from '@/src/theme/ThemeProvider';
import { formatDateTime } from '@/src/utils/date';

interface Props {
  photos: FormPhoto[];
  onAdd: () => void;
  adding?: boolean;
  disabled?: boolean;
}

function usePhotoUri(photo: FormPhoto): {
  uri: string | null;
  loading: boolean;
} {
  const [uri, setUri] = useState<string | null>(photo.data_url ?? null);
  const [loading, setLoading] = useState(!photo.data_url);

  useEffect(() => {
    let active = true;
    if (photo.data_url) {
      setUri(photo.data_url);
      setLoading(false);
      return () => {
        active = false;
      };
    }

    setUri(null);
    setLoading(true);
    void readBlob(photo.id).then((value) => {
      if (!active) return;
      setUri(value);
      setLoading(false);
    });

    return () => {
      active = false;
    };
  }, [photo.data_url, photo.id]);

  return { uri, loading };
}

function PhotoThumb({
  photo,
  onPress,
}: {
  photo: FormPhoto;
  onPress: (photo: FormPhoto) => void;
}) {
  const { isDark } = useTheme();
  const styles = isDark ? darkStyles : lightStyles;
  const { uri, loading } = usePhotoUri(photo);

  return (
    <Pressable
      accessibilityRole="imagebutton"
      accessibilityLabel={photo.name}
      onPress={() => onPress(photo)}
      style={styles.thumbWrap}>
      {loading ? (
        <ActivityIndicator color={styles.thumbHint.color} />
      ) : uri ? (
        <Image source={{ uri }} style={styles.thumb} />
      ) : (
        <Text style={styles.thumbMissing}>—</Text>
      )}
    </Pressable>
  );
}

export function FormPhotos({ photos, onAdd, adding = false, disabled = false }: Props) {
  const { colors, isDark } = useTheme();
  const styles = isDark ? darkStyles : lightStyles;
  const [preview, setPreview] = useState<{ photo: FormPhoto; uri: string } | null>(
    null,
  );

  const atLimit = photos.length >= MAX_FORM_PHOTOS;

  async function openPreview(photo: FormPhoto) {
    const uri = photo.data_url ?? (await readBlob(photo.id));
    if (uri) setPreview({ photo, uri });
  }

  return (
    <>
      <Card style={styles.card}>
        <View style={styles.header}>
          <Text style={styles.title}>Fotoğraflar</Text>
          <Text style={styles.count}>
            {photos.length}/{MAX_FORM_PHOTOS}
          </Text>
        </View>

        {photos.length === 0 ? (
          <Text style={styles.empty}>Henüz fotoğraf eklenmedi.</Text>
        ) : (
          <View style={styles.grid}>
            {photos.map((photo) => (
              <PhotoThumb key={photo.id} photo={photo} onPress={openPreview} />
            ))}
          </View>
        )}

        {atLimit ? (
          <Text style={styles.limit}>
            Bir forma en fazla {MAX_FORM_PHOTOS} fotoğraf eklenebilir.
          </Text>
        ) : null}

        {disabled || atLimit ? null : (
          <Button
            title={adding ? 'Fotoğraf işleniyor…' : 'Fotoğraf çek'}
            variant="secondary"
            onPress={onAdd}
            loading={adding}
          />
        )}
      </Card>

      <Modal
        visible={preview != null}
        transparent
        animationType="fade"
        onRequestClose={() => setPreview(null)}>
        <View style={styles.viewerOverlay}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Fotoğrafı kapat"
            onPress={() => setPreview(null)}
            style={styles.viewerClose}>
            <Text style={styles.viewerCloseText}>×</Text>
          </Pressable>
          {preview ? (
            <>
              <Image
                source={{ uri: preview.uri }}
                style={styles.viewerImage}
                resizeMode="contain"
              />
              <Text style={styles.viewerCaption}>
                {preview.photo.name} · {formatDateTime(preview.photo.created_at)}
              </Text>
            </>
          ) : null}
        </View>
      </Modal>
    </>
  );
}

const createStyles = (colors: AppColors) =>
  StyleSheet.create({
    card: {
      gap: spacing.md,
    },
    header: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
    },
    title: {
      fontSize: 15,
      fontWeight: '800',
      color: colors.text,
    },
    count: {
      fontSize: 13,
      fontWeight: '700',
      color: colors.muted,
    },
    empty: {
      fontSize: 13,
      color: colors.muted,
    },
    grid: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      gap: spacing.sm,
    },
    thumbWrap: {
      width: 84,
      height: 84,
      borderRadius: radius.md,
      overflow: 'hidden',
      backgroundColor: colors.surfaceAlt,
      borderWidth: 1,
      borderColor: colors.border,
      alignItems: 'center',
      justifyContent: 'center',
    },
    thumb: {
      width: '100%',
      height: '100%',
    },
    thumbHint: {
      color: colors.muted,
    },
    thumbMissing: {
      fontSize: 18,
      color: colors.muted,
    },
    limit: {
      fontSize: 12,
      color: colors.warning,
    },
    viewerOverlay: {
      flex: 1,
      backgroundColor: 'rgba(0, 0, 0, 0.92)',
      alignItems: 'center',
      justifyContent: 'center',
      padding: spacing.lg,
    },
    viewerClose: {
      position: 'absolute',
      top: spacing.xxl,
      right: spacing.lg,
      zIndex: 2,
      width: 40,
      height: 40,
      borderRadius: radius.pill,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: 'rgba(255, 255, 255, 0.16)',
    },
    viewerCloseText: {
      fontSize: 26,
      lineHeight: 28,
      color: colors.white,
    },
    viewerImage: {
      width: '100%',
      height: '80%',
    },
    viewerCaption: {
      marginTop: spacing.md,
      fontSize: 12,
      color: colors.white,
      textAlign: 'center',
    },
  });

const lightStyles = createStyles(lightColors);
const darkStyles = createStyles(darkColors);

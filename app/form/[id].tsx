import { useEffect, useState } from 'react';
import { router, useLocalSearchParams } from 'expo-router';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import { api } from '@/src/api/client';
import { qk } from '@/src/api/query-keys';
import type { FormValue } from '@/src/api/types';
import { useAuthStore, useCapability } from '@/src/auth/store';
import { AppBar } from '@/src/components/AppBar';
import { FormStatusBadge } from '@/src/components/Badge';
import { Button } from '@/src/components/Button';
import { Card } from '@/src/components/Card';
import { FormPhotos } from '@/src/components/FormPhotos';
import { Screen } from '@/src/components/Screen';
import { SignaturePad } from '@/src/components/SignaturePad';
import { FormRenderer } from '@/src/forms/FormRenderer';
import { captureFormPhoto } from '@/src/media/photo';
import { AppColors, darkColors, lightColors, spacing } from '@/src/theme';
import { useTheme } from '@/src/theme/ThemeProvider';
import { confirmAction } from '@/src/utils/confirm';
import { formatDateTime } from '@/src/utils/date';
import { SERVICE_TYPE } from '@/src/utils/labels';
import { showMessage } from '@/src/utils/message';

export default function FormDetailScreen() {
  const { colors, isDark } = useTheme();
  const styles = isDark ? darkStyles : lightStyles;

  const params = useLocalSearchParams();
  const rawId = params.id;
  const id = Number(Array.isArray(rawId) ? rawId[0] : rawId);

  const canFill = useCapability('forms.fill');
  const canSign = useCapability('forms.sign');
  const canClose = useCapability('forms.close');
  const canUploadMedia = useCapability('media.upload');
  const userName = useAuthStore((state) => state.user?.name);
  const queryClient = useQueryClient();

  const [values, setValues] = useState<Record<string, FormValue>>({});
  const [signType, setSignType] = useState<'customer' | 'staff' | null>(null);

  const { data: form, isLoading, isError, error } = useQuery({
    queryKey: qk.form(id),
    queryFn: () => api.getForm(id),
    enabled: Number.isFinite(id),
  });

  useEffect(() => {
    if (form) {
      setValues({ ...form.fields });
    }
  }, [form?.id]);

  function refresh() {
    void queryClient.invalidateQueries({ queryKey: qk.form(id) });
    void queryClient.invalidateQueries({ queryKey: ['forms'] });
    if (form?.operation_id) {
      void queryClient.invalidateQueries({ queryKey: qk.job(form.operation_id) });
    }
  }

  const saveMutation = useMutation({
    mutationFn: () => api.saveForm(id, values),
    onSuccess: () => {
      refresh();
      showMessage('Kaydedildi', 'Form taslağı kaydedildi.');
    },
    onError: (caught) => {
      showMessage('Hata', caught instanceof Error ? caught.message : 'Form kaydedilemedi.');
    },
  });

  const signMutation = useMutation({
    mutationFn: (input: { type: 'customer' | 'staff'; image: string }) =>
      api.signForm(
        id,
        input.type,
        input.type === 'customer'
          ? form?.customer_name ?? 'Müşteri Yetkilisi'
          : userName ?? 'Saha Personeli',
        input.image,
      ),
    onSuccess: () => {
      refresh();
      showMessage('İmza eklendi', 'İmza forma kaydedildi.');
    },
    onError: (caught) => {
      showMessage('Hata', caught instanceof Error ? caught.message : 'İmza eklenemedi.');
    },
  });

  const photoMutation = useMutation({
    mutationFn: async () => {
      const photo = await captureFormPhoto();
      if (!photo) return null;
      return api.addFormPhoto(id, photo);
    },
    onSuccess: (updated) => {
      if (!updated) return;
      refresh();
      showMessage('Fotoğraf eklendi', 'Fotoğraf forma eklendi.');
    },
    onError: (caught) => {
      showMessage(
        'Fotoğraf eklenemedi',
        caught instanceof Error ? caught.message : 'Kamera açılamadı.',
      );
    },
  });

  const completeMutation = useMutation({
    mutationFn: () => api.completeForm(id),
    onSuccess: () => {
      refresh();
      showMessage('Tamamlandı', 'Form "imza bekliyor" durumuna alındı.');
    },
    onError: (caught) => {
      showMessage('Hata', caught instanceof Error ? caught.message : 'Form tamamlanamadı.');
    },
  });

  const closeMutation = useMutation({
    mutationFn: () => api.closeForm(id),
    onSuccess: () => {
      refresh();
      showMessage('Kapatıldı', 'Form kapatıldı.');
    },
    onError: (caught) => {
      showMessage('Hata', caught instanceof Error ? caught.message : 'Form kapatılamadı.');
    },
  });

  if (isLoading) {
    return (
      <Screen edges={['top', 'bottom', 'left', 'right']}>
        <AppBar title="Form" />
        <View style={styles.center}>
          <ActivityIndicator color={colors.primaryDark} />
        </View>
      </Screen>
    );
  }

  if (isError || !form) {
    return (
      <Screen edges={['top', 'bottom', 'left', 'right']}>
        <AppBar title="Form" />
        <View style={styles.center}>
          <Text style={styles.errorTitle}>Form yüklenemedi</Text>
          <Text style={styles.errorText}>
            {error instanceof Error ? error.message : 'Kayıt bulunamadı.'}
          </Text>
          <Button title="Geri dön" variant="secondary" onPress={() => router.back()} />
        </View>
      </Screen>
    );
  }

  const locked = ['done', 'cancel'].includes(form.status);

  function handleSign(type: 'customer' | 'staff') {
    if (!canSign) {
      showMessage('Yetki yok', 'İmza ekleme yetkin bulunmuyor.');
      return;
    }
    setSignType(type);
  }

  function handleSaveSignature(image: string) {
    if (!signType) return;
    const type = signType;
    setSignType(null);
    signMutation.mutate({ type, image });
  }

  function confirmClose() {
    confirmAction(
      'Formu kapat',
      'Form kapatıldığında değiştirilemez. Devam edilsin mi?',
      () => closeMutation.mutate(),
    );
  }

  return (
    <Screen edges={['top', 'bottom', 'left', 'right']}>
      <AppBar
        title={form.name}
        subtitle={`${SERVICE_TYPE[form.service_type]} · ${form.customer_name}`}
      />

      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        keyboardVerticalOffset={8}>
        <ScrollView
          contentContainerStyle={styles.content}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled">
          <Card>
            <View style={styles.rowBetween}>
              <FormStatusBadge status={form.status} />
              <Text style={[styles.signed, form.signed ? styles.signedOk : null]}>
                {form.signed ? 'İmzalar tamam' : 'İmza bekliyor'}
              </Text>
            </View>
            <Text style={styles.customer}>{form.customer_name}</Text>
            <Text style={styles.subject}>{form.subject}</Text>

            {form.operation_id ? (
              <Pressable
                onPress={() =>
                  router.push({
                    pathname: '/job/[id]',
                    params: { id: String(form.operation_id) },
                  })
                }
                style={styles.linkRow}>
                <Text style={styles.link}>Bağlı işi aç</Text>
                <Text style={styles.chevron}>›</Text>
              </Pressable>
            ) : (
              <Text style={styles.noJob}>İş emrine bağlı değil (form merkezli).</Text>
            )}

            {!locked ? (
              <Text style={styles.demoNote}>
                Değişiklikler çevrimdışıyken kuyruğa alınır; bağlantı gelince
                otomatik gönderilir.
              </Text>
            ) : null}
          </Card>

          <FormRenderer
            schema={form.schema}
            values={values}
            signatures={form.signatures}
            onChange={(key, value) => setValues((current) => ({ ...current, [key]: value }))}
            onSign={handleSign}
            disabled={locked || !canFill}
            signDisabled={locked || !canSign}
          />

          <FormPhotos
            photos={form.photos ?? []}
            onAdd={() => photoMutation.mutate()}
            adding={photoMutation.isPending}
            disabled={locked || !canUploadMedia}
          />
        </ScrollView>
      </KeyboardAvoidingView>

      <View style={styles.bottomBar}>
        {locked ? (
          <Text style={styles.lockedText}>
            Bu form {form.status === 'done' ? 'kapatıldı' : 'iptal edildi'}.
          </Text>
        ) : (
          <>
            {canFill ? (
              <Button
                title="Kaydet"
                variant="secondary"
                onPress={() => saveMutation.mutate()}
                loading={saveMutation.isPending}
              />
            ) : null}
            {canFill && form.status === 'new' ? (
              <Button
                title="Formu tamamla"
                onPress={() => completeMutation.mutate()}
                loading={completeMutation.isPending}
              />
            ) : null}
            {canClose && form.status === 'completed' && form.signed ? (
              <Button
                title="Formu kapat"
                variant="danger"
                onPress={confirmClose}
                loading={closeMutation.isPending}
              />
            ) : null}
            {canClose && form.status === 'completed' && !form.signed ? (
              <Text style={styles.lockedText}>
                Kapatmak için müşteri ve personel imzası gerekli.
              </Text>
            ) : null}
            {!canFill && !canClose ? (
              <Text style={styles.lockedText}>Bu form üzerinde işlem yetkin yok.</Text>
            ) : null}
          </>
        )}
      </View>

      <SignaturePad
        visible={signType != null}
        title={signType === 'staff' ? 'Personel imzası' : 'Müşteri imzası'}
        onCancel={() => setSignType(null)}
        onSave={handleSaveSignature}
      />
    </Screen>
  );
}

const createStyles = (colors: AppColors) => StyleSheet.create({
  flex: {
    flex: 1,
  },
  content: {
    paddingHorizontal: spacing.lg,
    paddingBottom: 180,
    gap: spacing.md,
  },
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.xl,
    gap: spacing.sm,
  },
  rowBetween: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  signed: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.warning,
  },
  signedOk: {
    color: colors.success,
  },
  customer: {
    marginTop: spacing.md,
    fontSize: 18,
    fontWeight: '800',
    color: colors.text,
  },
  subject: {
    marginTop: 2,
    fontSize: 13,
    color: colors.muted,
  },
  linkRow: {
    marginTop: spacing.md,
    paddingTop: spacing.md,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  link: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.primaryDark,
  },
  chevron: {
    fontSize: 22,
    color: colors.primaryDark,
  },
  noJob: {
    marginTop: spacing.md,
    paddingTop: spacing.md,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    fontSize: 12,
    color: colors.muted,
  },
  demoNote: {
    marginTop: spacing.md,
    fontSize: 11,
    color: colors.muted,
  },
  bottomBar: {
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.md,
    paddingBottom: spacing.sm,
    gap: spacing.sm,
    backgroundColor: colors.surface,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  lockedText: {
    fontSize: 12,
    color: colors.muted,
    textAlign: 'center',
    paddingVertical: spacing.xs,
  },
  errorTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: colors.text,
  },
  errorText: {
    fontSize: 13,
    color: colors.muted,
    textAlign: 'center',
  },
});

const lightStyles = createStyles(lightColors);
const darkStyles = createStyles(darkColors);

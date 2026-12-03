import {
  Image,
  Pressable,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
} from 'react-native';
import type {
  FormField,
  FormLine,
  FormSchema,
  FormValue,
  SignatureInfo,
} from '@/src/api/types';
import { Card } from '@/src/components/Card';
import { AppColors, darkColors, lightColors, radius, spacing } from '@/src/theme';
import { useTheme } from '@/src/theme/ThemeProvider';
import { formatDateTime } from '@/src/utils/date';

interface Props {
  schema: FormSchema;
  values: Record<string, FormValue>;
  signatures: { customer: SignatureInfo; staff: SignatureInfo };
  onChange: (key: string, value: FormValue) => void;
  onSign: (type: 'customer' | 'staff') => void;
  disabled?: boolean;
  signDisabled?: boolean;
}

function asText(value: FormValue): string {
  if (value == null || Array.isArray(value)) return '';
  return String(value);
}

function asBool(value: FormValue): boolean {
  return value === true;
}

function asArray(value: FormValue): string[] {
  if (!Array.isArray(value)) return [];
  if (value.length === 0) return [];
  return typeof value[0] === 'string' ? (value as string[]) : [];
}

function asLines(value: FormValue): FormLine[] {
  if (!Array.isArray(value)) return [];
  if (value.length === 0) return [];
  return typeof value[0] === 'object' ? (value as FormLine[]) : [];
}

export function FormRenderer({
  schema,
  values,
  signatures,
  onChange,
  onSign,
  disabled = false,
  signDisabled = false,
}: Props) {
  const { colors, isDark } = useTheme();
  const styles = isDark ? darkStyles : lightStyles;

  function addLine(field: FormField) {
    const blank: FormLine = {};
    (field.columns ?? []).forEach((column) => {
      blank[column.key] = '';
    });
    onChange(field.key, [...asLines(values[field.key]), blank]);
  }

  function updateLine(key: string, index: number, column: string, value: string) {
    const lines = [...asLines(values[key])];
    lines[index] = { ...lines[index], [column]: value };
    onChange(key, lines);
  }

  function removeLine(key: string, index: number) {
    onChange(
      key,
      asLines(values[key]).filter((_, lineIndex) => lineIndex !== index),
    );
  }

  function renderField(field: FormField) {
    const value = values[field.key];

    if (field.type === 'signature') {
      const type = field.key === 'staff_signature' ? 'staff' : 'customer';
      const info = signatures[type];
      return (
        <View key={field.key} style={styles.fieldBlock}>
          <Text style={styles.label}>{field.label}</Text>
          <View
            style={[
              styles.signatureBox,
              info.signed ? styles.signatureSigned : null,
              info.image ? styles.signatureImageBox : null,
            ]}>
            {info.signed ? (
              <>
                {info.image ? (
                  <Image
                    source={{ uri: info.image }}
                    style={styles.signatureImage}
                    resizeMode="contain"
                  />
                ) : null}
                <Text style={styles.signatureName}>{info.name ?? 'İmzalandı'}</Text>
                {info.signed_on ? (
                  <Text style={styles.signatureMeta}>{formatDateTime(info.signed_on)}</Text>
                ) : null}
              </>
            ) : (
              <Text style={styles.signatureHint}>İmza bekleniyor</Text>
            )}
          </View>
          {!signDisabled && !info.signed ? (
            <Pressable onPress={() => onSign(type)} style={styles.demoButton}>
              <Text style={styles.demoButtonText}>İmzala</Text>
            </Pressable>
          ) : null}
        </View>
      );
    }

    if (field.type === 'boolean') {
      return (
        <View key={field.key} style={styles.switchRow}>
          <Text style={styles.switchLabel}>{field.label}</Text>
          <Switch
            value={asBool(value)}
            onValueChange={(next) => onChange(field.key, next)}
            disabled={disabled}
            trackColor={{ true: colors.primary, false: colors.border }}
            thumbColor={colors.white}
          />
        </View>
      );
    }

    if (field.type === 'lines') {
      const lines = asLines(value);
      const columns = field.columns ?? [];

      return (
        <View key={field.key} style={styles.fieldBlock}>
          <Text style={styles.label}>{field.label}</Text>
          <View style={styles.table}>
            <View style={styles.tableHeader}>
              {columns.map((column) => (
                <Text
                  key={column.key}
                  style={[styles.th, { flex: column.flex ?? 1 }]}
                  numberOfLines={1}>
                  {column.label}
                </Text>
              ))}
              {!disabled ? <View style={styles.removeCell} /> : null}
            </View>

            {lines.length === 0 ? (
              <Text style={styles.emptyLines}>Henüz satır yok.</Text>
            ) : (
              lines.map((line, index) => (
                <View key={`${field.key}-${index}`} style={styles.tableRow}>
                  {columns.map((column) => (
                    <View key={column.key} style={{ flex: column.flex ?? 1 }}>
                      {!disabled && column.editable ? (
                        <TextInput
                          value={String(line[column.key] ?? '')}
                          onChangeText={(next) =>
                            updateLine(field.key, index, column.key, next)
                          }
                          keyboardType={column.type === 'number' ? 'decimal-pad' : 'default'}
                          style={styles.cellInput}
                          placeholderTextColor={colors.muted}
                        />
                      ) : (
                        <Text style={styles.cellText} numberOfLines={2}>
                          {String(line[column.key] ?? '—')}
                        </Text>
                      )}
                    </View>
                  ))}
                  {!disabled ? (
                    <Pressable
                      onPress={() => removeLine(field.key, index)}
                      hitSlop={8}
                      style={styles.removeCell}>
                      <Text style={styles.removeText}>×</Text>
                    </Pressable>
                  ) : null}
                </View>
              ))
            )}
          </View>

          {!disabled ? (
            <Pressable onPress={() => addLine(field)} style={styles.addLine}>
              <Text style={styles.addLineText}>+ Satır ekle</Text>
            </Pressable>
          ) : null}
        </View>
      );
    }

    if (field.type === 'select') {
      const current = asText(value);
      return (
        <View key={field.key} style={styles.fieldBlock}>
          <Text style={styles.label}>{field.label}</Text>
          <View style={styles.optionWrap}>
            {(field.options ?? []).map((option) => {
              const active = current === option.value;
              return (
                <Pressable
                  key={option.value}
                  disabled={disabled}
                  onPress={() => onChange(field.key, option.value)}
                  style={[styles.optionChip, active ? styles.optionChipActive : null]}>
                  <Text style={[styles.optionText, active ? styles.optionTextActive : null]}>
                    {option.label}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </View>
      );
    }

    if (field.type === 'multiselect') {
      const current = asArray(value);
      return (
        <View key={field.key} style={styles.fieldBlock}>
          <Text style={styles.label}>{field.label}</Text>
          <View style={styles.optionWrap}>
            {(field.options ?? []).map((option) => {
              const active = current.includes(option.value);
              return (
                <Pressable
                  key={option.value}
                  disabled={disabled}
                  onPress={() =>
                    onChange(
                      field.key,
                      active
                        ? current.filter((item) => item !== option.value)
                        : [...current, option.value],
                    )
                  }
                  style={[styles.optionChip, active ? styles.optionChipActive : null]}>
                  <Text style={[styles.optionText, active ? styles.optionTextActive : null]}>
                    {option.label}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </View>
      );
    }

    const textValue = asText(value);

    return (
      <View key={field.key} style={styles.fieldBlock}>
        <Text style={styles.label}>
          {field.label}
          {field.required ? <Text style={styles.required}> *</Text> : null}
        </Text>
        {field.readonly || disabled ? (
          <Text style={styles.readonlyValue}>{textValue || '—'}</Text>
        ) : (
          <TextInput
            value={textValue}
            onChangeText={(next) => onChange(field.key, next)}
            placeholder={field.placeholder}
            placeholderTextColor={colors.muted}
            keyboardType={field.type === 'number' ? 'decimal-pad' : 'default'}
            multiline={field.type === 'textarea'}
            textAlignVertical={field.type === 'textarea' ? 'top' : 'center'}
            style={[styles.input, field.type === 'textarea' ? styles.textarea : null]}
            selectionColor={colors.primary}
          />
        )}
        {field.help ? <Text style={styles.help}>{field.help}</Text> : null}
      </View>
    );
  }

  return (
    <>
      {schema.sections.map((section) => (
        <Card key={section.title} style={styles.sectionCard}>
          <Text style={styles.sectionTitle}>{section.title}</Text>
          <View style={styles.sectionBody}>{section.fields.map(renderField)}</View>
        </Card>
      ))}
    </>
  );
}

const createStyles = (colors: AppColors) => StyleSheet.create({
  sectionCard: {
    marginBottom: spacing.md,
  },
  sectionTitle: {
    fontSize: 15,
    fontWeight: '800',
    color: colors.text,
    marginBottom: spacing.md,
  },
  sectionBody: {
    gap: spacing.lg,
  },
  fieldBlock: {
    gap: spacing.sm,
  },
  label: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.text,
  },
  required: {
    color: colors.dangerText,
  },
  help: {
    fontSize: 11,
    color: colors.muted,
  },
  input: {
    minHeight: 46,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.inputBackground,
    borderRadius: radius.md,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    fontSize: 15,
    color: colors.text,
  },
  textarea: {
    minHeight: 96,
    paddingTop: spacing.md,
  },
  readonlyValue: {
    fontSize: 15,
    color: colors.text,
    paddingVertical: spacing.sm,
  },
  switchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.md,
  },
  switchLabel: {
    flex: 1,
    fontSize: 14,
    color: colors.text,
  },
  optionWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  optionChip: {
    paddingHorizontal: spacing.md,
    paddingVertical: 8,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.inputBackground,
  },
  optionChipActive: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  optionText: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.muted,
  },
  optionTextActive: {
    color: colors.onPrimary,
  },
  table: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    overflow: 'hidden',
  },
  tableHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.sm,
    backgroundColor: colors.surfaceAlt,
  },
  th: {
    fontSize: 11,
    fontWeight: '700',
    color: colors.muted,
  },
  tableRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.sm,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  cellInput: {
    minHeight: 34,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.sm,
    paddingHorizontal: spacing.sm,
    fontSize: 13,
    color: colors.text,
    backgroundColor: colors.inputBackground,
  },
  cellText: {
    fontSize: 13,
    color: colors.text,
  },
  emptyLines: {
    padding: spacing.md,
    fontSize: 12,
    color: colors.muted,
  },
  removeCell: {
    width: 24,
    alignItems: 'center',
    justifyContent: 'center',
  },
  removeText: {
    fontSize: 20,
    color: colors.dangerText,
    lineHeight: 22,
  },
  addLine: {
    alignSelf: 'flex-start',
    paddingVertical: spacing.xs,
  },
  addLineText: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.primaryDark,
  },
  signatureBox: {
    minHeight: 84,
    borderRadius: radius.md,
    borderWidth: 1.5,
    borderStyle: 'dashed',
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.md,
    backgroundColor: colors.signatureBackground,
  },
  signatureSigned: {
    borderStyle: 'solid',
    borderColor: colors.success,
    backgroundColor: colors.successSoft,
  },
  signatureImageBox: {
    backgroundColor: colors.white,
  },
  signatureImage: {
    width: '100%',
    height: 72,
    marginBottom: 2,
  },
  signatureName: {
    fontSize: 15,
    fontWeight: '700',
    color: colors.success,
  },
  signatureMeta: {
    marginTop: 2,
    fontSize: 11,
    color: colors.success,
  },
  signatureHint: {
    fontSize: 13,
    color: colors.muted,
  },
  demoButton: {
    alignSelf: 'flex-start',
    paddingVertical: spacing.xs,
  },
  demoButtonText: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.primaryDark,
  },
});

const lightStyles = createStyles(lightColors);
const darkStyles = createStyles(darkColors);

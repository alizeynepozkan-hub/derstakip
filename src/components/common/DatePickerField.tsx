/**
 * Tarih seçme alanı (ek kütüphane gerektirmez, telefon ve web'de aynı çalışır):
 * seçili tarih + bir gün geri/ileri okları + hızlı seçenekler ("Bugün", "Yarın", "1 hafta sonra" veya
 * geçmiş tarihler için "Dün", "1 hafta önce").
 * Değer "YYYY-MM-DD" biçimindedir.
 */
import { Ionicons } from '@expo/vector-icons';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { colors, radius, spacing, typography } from '@/constants/theme';
import { addDays, parseLocalDate, startOfDay, toDateString } from '@/utils/date';
import { formatDueLabel, formatLongDate } from '@/utils/format';

export interface QuickDateOption {
  label: string;
  days: number; // Bugüne göre gün farkı (negatif = geçmiş)
}

/** Teslim tarihi gibi ileri tarihler için. */
export const FUTURE_DATE_OPTIONS: QuickDateOption[] = [
  { label: 'Bugün', days: 0 },
  { label: 'Yarın', days: 1 },
  { label: '3 gün sonra', days: 3 },
  { label: '1 hafta sonra', days: 7 },
  { label: '2 hafta sonra', days: 14 },
];

/** Deneme tarihi gibi geçmiş tarihler için. */
export const PAST_DATE_OPTIONS: QuickDateOption[] = [
  { label: 'Bugün', days: 0 },
  { label: 'Dün', days: -1 },
  { label: '2 gün önce', days: -2 },
  { label: '1 hafta önce', days: -7 },
];

interface DatePickerFieldProps {
  label: string;
  value: string;
  onChange: (value: string) => void;
  quickOptions?: QuickDateOption[];
  /** "Yarın", "2 gün gecikti" gibi göreli metni göster (teslim tarihleri için). */
  showRelative?: boolean;
  /** Bu tarihten (YYYY-MM-DD) ileri gidilemez. */
  maxDate?: string;
}

export function DatePickerField({ label, value, onChange, quickOptions = FUTURE_DATE_OPTIONS, showRelative = true, maxDate }: DatePickerFieldProps) {
  const date = parseLocalDate(value);
  const shift = (days: number) => onChange(toDateString(addDays(date, days)));
  const atMax = !!maxDate && value >= maxDate;

  return (
    <View style={styles.wrapper}>
      <Text style={typography.label}>{label}</Text>
      <View style={styles.box}>
        <Pressable accessibilityRole="button" accessibilityLabel="Bir gün önce" hitSlop={8} onPress={() => shift(-1)} style={styles.arrow}>
          <Ionicons name="chevron-back" size={20} color={colors.primary} />
        </Pressable>
        <View style={styles.center}>
          <Text style={styles.date}>{formatLongDate(date)}</Text>
          {showRelative && <Text style={styles.relative}>{formatDueLabel(value)}</Text>}
        </View>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Bir gün sonra"
          hitSlop={8}
          disabled={atMax}
          onPress={() => shift(1)}
          style={[styles.arrow, atMax && styles.disabled]}
        >
          <Ionicons name="chevron-forward" size={20} color={colors.primary} />
        </Pressable>
      </View>
      <View style={styles.quickRow}>
        {quickOptions.map((option) => {
          const optionValue = toDateString(addDays(startOfDay(), option.days));
          const selected = optionValue === value;
          return (
            <Pressable
              key={option.label}
              accessibilityRole="button"
              accessibilityState={{ selected }}
              onPress={() => onChange(optionValue)}
              style={({ pressed }) => [styles.chip, selected && styles.chipSelected, pressed && styles.pressed]}
            >
              <Text style={[styles.chipText, selected && styles.chipTextSelected]}>{option.label}</Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: { gap: spacing.xs + 2 },
  box: {
    flexDirection: 'row',
    alignItems: 'center',
    height: 58,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  arrow: { width: 48, height: '100%', alignItems: 'center', justifyContent: 'center' },
  disabled: { opacity: 0.3 },
  center: { flex: 1, alignItems: 'center', gap: 2 },
  date: { fontSize: 15, fontWeight: '600', color: colors.text },
  relative: { fontSize: 12, color: colors.textMuted },
  quickRow: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm, marginTop: spacing.xs },
  chip: {
    paddingHorizontal: spacing.md,
    paddingVertical: 6,
    borderRadius: radius.full,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  chipSelected: { backgroundColor: colors.primarySoft, borderColor: colors.primary },
  pressed: { opacity: 0.7 },
  chipText: { fontSize: 13, color: colors.textMuted, fontWeight: '500' },
  chipTextSelected: { color: colors.primary, fontWeight: '600' },
});

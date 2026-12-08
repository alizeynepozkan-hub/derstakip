/**
 * Hafta seçici: ‹  7 – 13 Aralık 2026  ›  (Pazartesi–Pazar). Gelecek haftalara geçilmez.
 * value: haftanın Pazartesi günü "YYYY-MM-DD".
 */
import { Ionicons } from '@expo/vector-icons';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { colors, radius, spacing } from '@/constants/theme';
import { addDays, parseLocalDate, startOfWeek, toDateString } from '@/utils/date';
import { formatWeekRange } from '@/utils/format';

export const currentWeekStart = () => toDateString(startOfWeek());

export function WeekPicker({ value, onChange }: { value: string; onChange: (weekStart: string) => void }) {
  const start = parseLocalDate(value);
  const isCurrent = value >= currentWeekStart();
  const weeksAgo = Math.round((parseLocalDate(currentWeekStart()).getTime() - start.getTime()) / (7 * 86_400_000));
  const shift = (weeks: number) => onChange(toDateString(addDays(start, weeks * 7)));

  return (
    <View style={styles.row}>
      <Pressable accessibilityRole="button" accessibilityLabel="Önceki hafta" hitSlop={8} onPress={() => shift(-1)} style={styles.arrow}>
        <Ionicons name="chevron-back" size={22} color={colors.primary} />
      </Pressable>
      <View style={styles.center}>
        <Text style={styles.range}>{formatWeekRange(value, toDateString(addDays(start, 6)))}</Text>
        <Text style={styles.sub}>{isCurrent ? 'Bu hafta' : weeksAgo === 1 ? 'Geçen hafta' : `${weeksAgo} hafta önce`}</Text>
      </View>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Sonraki hafta"
        accessibilityState={{ disabled: isCurrent }}
        disabled={isCurrent}
        hitSlop={8}
        onPress={() => shift(1)}
        style={[styles.arrow, isCurrent && styles.disabled]}
      >
        <Ionicons name="chevron-forward" size={22} color={colors.primary} />
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.xs,
  },
  arrow: { padding: spacing.sm, borderRadius: radius.sm, backgroundColor: colors.primarySoft },
  disabled: { opacity: 0.3 },
  center: { flex: 1, alignItems: 'center', gap: 2 },
  range: { fontSize: 15, fontWeight: '700', color: colors.text },
  sub: { fontSize: 12, color: colors.textMuted },
});

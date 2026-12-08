/**
 * Hafta ve gün seçici: üstte hafta aralığı (önceki / sonraki hafta okları, "Bugün"), altta Pazartesi–Pazar
 * 7 gün. Programı olan günlerde blok sayısı gösterilir. Hafta sonu günleri de seçilebilir.
 */
import { Ionicons } from '@expo/vector-icons';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { colors, radius, spacing } from '@/constants/theme';
import { addDays, parseLocalDate, startOfWeek, toDateString } from '@/utils/date';
import { formatWeekRange } from '@/utils/format';

const DAY_SHORT = ['Pzt', 'Sal', 'Çar', 'Per', 'Cum', 'Cmt', 'Paz'];

/** Seçili tarihin haftasının Pazartesi'si ("YYYY-MM-DD"). */
export const weekStartOf = (date: string) => toDateString(startOfWeek(parseLocalDate(date)));

export const todayString = () => toDateString(new Date());

interface WeekDayStripProps {
  selected: string;
  onSelect: (date: string) => void;
  /** Gün → blok sayısı */
  counts?: Record<string, number>;
  /** Gün → tamamlanan / işaretlenebilir blok (öğrenci görünümü) */
  progress?: Record<string, { done: number; total: number }>;
}

export function WeekDayStrip({ selected, onSelect, counts, progress }: WeekDayStripProps) {
  const weekStart = weekStartOf(selected);
  const monday = parseLocalDate(weekStart);
  const days = Array.from({ length: 7 }, (_, i) => toDateString(addDays(monday, i)));
  const today = todayString();
  const selectedIndex = days.indexOf(selected);

  const shiftWeek = (weeks: number) => onSelect(toDateString(addDays(monday, weeks * 7 + Math.max(0, selectedIndex))));

  return (
    <View style={styles.wrapper}>
      <View style={styles.header}>
        <Pressable accessibilityRole="button" accessibilityLabel="Önceki hafta" hitSlop={8} onPress={() => shiftWeek(-1)} style={styles.arrow}>
          <Ionicons name="chevron-back" size={20} color={colors.primary} />
        </Pressable>
        <Text style={styles.range}>{formatWeekRange(days[0], days[6])}</Text>
        <Pressable accessibilityRole="button" accessibilityLabel="Sonraki hafta" hitSlop={8} onPress={() => shiftWeek(1)} style={styles.arrow}>
          <Ionicons name="chevron-forward" size={20} color={colors.primary} />
        </Pressable>
        {!days.includes(today) || selected !== today ? (
          <Pressable accessibilityRole="button" onPress={() => onSelect(today)} style={styles.todayButton}>
            <Text style={styles.todayText}>Bugün</Text>
          </Pressable>
        ) : null}
      </View>

      <View style={styles.days}>
        {days.map((day, i) => {
          const isSelected = day === selected;
          const isToday = day === today;
          const count = counts?.[day] ?? 0;
          const prog = progress?.[day];
          const allDone = !!prog && prog.total > 0 && prog.done === prog.total;
          return (
            <Pressable
              key={day}
              accessibilityRole="button"
              accessibilityState={{ selected: isSelected }}
              accessibilityLabel={`${DAY_SHORT[i]} ${parseLocalDate(day).getDate()}${count ? `, ${count} blok` : ''}`}
              onPress={() => onSelect(day)}
              style={({ pressed }) => [styles.day, i >= 5 && styles.weekend, isSelected && styles.daySelected, pressed && styles.pressed]}
            >
              <Text style={[styles.dayName, isSelected && styles.textSelected]}>{DAY_SHORT[i]}</Text>
              <Text style={[styles.dayNumber, isToday && !isSelected && styles.todayNumber, isSelected && styles.textSelected]}>
                {parseLocalDate(day).getDate()}
              </Text>
              {prog && prog.total > 0 ? (
                <Text style={[styles.badge, isSelected && styles.textSelected, allDone && !isSelected && styles.badgeDone]}>
                  {prog.done}/{prog.total}
                </Text>
              ) : count > 0 ? (
                <Text style={[styles.badge, isSelected && styles.textSelected]}>{count}</Text>
              ) : (
                <View style={styles.badgePlaceholder} />
              )}
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: { gap: spacing.sm },
  header: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs },
  arrow: { padding: spacing.xs },
  range: { flex: 1, textAlign: 'center', fontSize: 15, fontWeight: '700', color: colors.text },
  todayButton: { paddingHorizontal: spacing.md, paddingVertical: 4, borderRadius: radius.full, backgroundColor: colors.primarySoft },
  todayText: { fontSize: 13, fontWeight: '600', color: colors.primary },
  days: { flexDirection: 'row', gap: 6 },
  day: {
    flex: 1,
    alignItems: 'center',
    gap: 2,
    paddingVertical: spacing.sm,
    borderRadius: radius.md,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  weekend: { backgroundColor: colors.background },
  daySelected: { backgroundColor: colors.primary, borderColor: colors.primary },
  pressed: { opacity: 0.7 },
  dayName: { fontSize: 11, fontWeight: '600', color: colors.textMuted },
  dayNumber: { fontSize: 17, fontWeight: '700', color: colors.text },
  todayNumber: { color: colors.primary },
  textSelected: { color: colors.white },
  badge: { fontSize: 11, fontWeight: '700', color: colors.primary },
  badgeDone: { color: colors.success },
  badgePlaceholder: { height: 14 },
});

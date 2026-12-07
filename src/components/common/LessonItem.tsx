/**
 * Ders programındaki tek bir dersi gösteren satır (saat, ders, konu, kişi).
 * Öğretmende öğrenci adı, öğrencide öğretmen adı gösterilir.
 */
import { Ionicons } from '@expo/vector-icons';
import { StyleSheet, Text, View } from 'react-native';

import { colors, radius, spacing } from '@/constants/theme';
import type { Lesson } from '@/types';
import { formatShortDate } from '@/utils/format';

/** showDate: farklı günlerdeki dersler listelenirken saatin üstünde kısa tarih ("8 Ara") gösterir. */
export function LessonItem({ lesson, showDate = false }: { lesson: Lesson; showDate?: boolean }) {
  const person = lesson.studentName ?? lesson.teacherName;
  return (
    <View style={styles.row}>
      <View style={[styles.time, showDate && styles.timeWide]}>
        {showDate && <Text style={styles.date}>{formatShortDate(lesson.date)}</Text>}
        <Text style={styles.start}>{lesson.startTime}</Text>
        <Text style={styles.end}>{lesson.endTime}</Text>
      </View>
      <View style={styles.bar} />
      <View style={styles.info}>
        <Text style={styles.subject}>{lesson.subject}</Text>
        <Text style={styles.topic} numberOfLines={1}>
          {lesson.topic}
        </Text>
        {person && (
          <View style={styles.personRow}>
            <Ionicons name="person-outline" size={13} color={colors.textMuted} />
            <Text style={styles.person}>{person}</Text>
          </View>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'stretch', gap: spacing.md, paddingVertical: spacing.sm },
  time: { width: 46, justifyContent: 'center' },
  timeWide: { width: 52 },
  date: { fontSize: 11, fontWeight: '600', color: colors.primary },
  start: { fontSize: 15, fontWeight: '700', color: colors.text },
  end: { fontSize: 12, color: colors.textLight },
  bar: { width: 4, borderRadius: radius.full, backgroundColor: colors.primary },
  info: { flex: 1, gap: 2 },
  subject: { fontSize: 15, fontWeight: '600', color: colors.text },
  topic: { fontSize: 13, color: colors.textMuted },
  personRow: { flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 2 },
  person: { fontSize: 12, color: colors.textMuted },
});

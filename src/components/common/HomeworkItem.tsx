/**
 * Tek bir ödevi gösteren satır: başlık, ders, teslim durumu ve çözülen soru ilerlemesi.
 * Öğretmende öğrenci adı, öğrencide öğretmen adı gösterilir. onPress verilirse dokunulabilir olur.
 */
import { Ionicons } from '@expo/vector-icons';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Badge, ProgressBar } from '@/components/ui';
import { colors, spacing } from '@/constants/theme';
import type { Homework, HomeworkStatus } from '@/types';
import { formatDueLabel, formatShortDate } from '@/utils/format';

const STATUS_STYLE: Record<HomeworkStatus, { color: string; bg: string; label?: string }> = {
  pending: { color: colors.info, bg: colors.infoSoft },
  late: { color: colors.danger, bg: colors.dangerSoft },
  completed: { color: colors.success, bg: colors.successSoft, label: 'Tamamlandı' },
};

interface HomeworkItemProps {
  homework: Homework;
  onPress?: () => void;
  /** Başlığın altında teslim tarihini de göster ("Teslim: 8 Ara"). */
  showDueDate?: boolean;
}

export function HomeworkItem({ homework, onPress, showDueDate = false }: HomeworkItemProps) {
  const status = STATUS_STYLE[homework.status];
  const progress = homework.questionCount ? homework.solvedCount / homework.questionCount : 0;
  const person = homework.studentName ?? homework.teacherName;
  const parts = [homework.subject, person, showDueDate ? `Teslim: ${formatShortDate(homework.dueDate)}` : undefined];
  const subtitle = parts.filter(Boolean).join(' · ');

  const content = (
    <>
      <View style={styles.top}>
        <View style={styles.texts}>
          <Text style={styles.title} numberOfLines={1}>
            {homework.title}
          </Text>
          <Text style={styles.subtitle} numberOfLines={1}>
            {subtitle}
          </Text>
        </View>
        <Badge label={status.label ?? formatDueLabel(homework.dueDate)} color={status.color} backgroundColor={status.bg} />
        {onPress && <Ionicons name="chevron-forward" size={18} color={colors.textLight} />}
      </View>
      <View style={styles.progressRow}>
        <View style={styles.flex}>
          <ProgressBar
            value={progress}
            color={homework.status === 'late' ? colors.danger : homework.status === 'completed' ? colors.success : colors.primary}
            height={6}
          />
        </View>
        <Text style={styles.count}>
          {homework.solvedCount}/{homework.questionCount} soru
        </Text>
      </View>
    </>
  );

  if (!onPress) return <View style={styles.container}>{content}</View>;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${homework.title} ödevi`}
      onPress={onPress}
      style={({ pressed }) => [styles.container, pressed && styles.pressed]}
    >
      {content}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  container: { gap: spacing.sm, paddingVertical: spacing.sm },
  pressed: { opacity: 0.6 },
  top: { flexDirection: 'row', alignItems: 'flex-start', gap: spacing.sm },
  texts: { flex: 1, gap: 2 },
  title: { fontSize: 15, fontWeight: '600', color: colors.text },
  subtitle: { fontSize: 13, color: colors.textMuted },
  progressRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  flex: { flex: 1 },
  count: { fontSize: 12, color: colors.textMuted, minWidth: 64, textAlign: 'right' },
});

/**
 * Tek bir ödevi gösteren satır: başlık, ders, teslim durumu ve çözülen soru ilerlemesi.
 */
import { StyleSheet, Text, View } from 'react-native';

import { Badge, ProgressBar } from '@/components/ui';
import { colors, spacing } from '@/constants/theme';
import type { Homework, HomeworkStatus } from '@/types';
import { formatDueLabel } from '@/utils/format';

const STATUS_STYLE: Record<HomeworkStatus, { color: string; bg: string; label?: string }> = {
  pending: { color: colors.info, bg: colors.infoSoft },
  late: { color: colors.danger, bg: colors.dangerSoft },
  completed: { color: colors.success, bg: colors.successSoft, label: 'Tamamlandı' },
};

export function HomeworkItem({ homework }: { homework: Homework }) {
  const status = STATUS_STYLE[homework.status];
  const progress = homework.questionCount ? homework.solvedCount / homework.questionCount : 0;
  const subtitle = homework.studentName ? `${homework.subject} · ${homework.studentName}` : homework.subject;

  return (
    <View style={styles.container}>
      <View style={styles.top}>
        <View style={styles.texts}>
          <Text style={styles.title} numberOfLines={1}>
            {homework.title}
          </Text>
          <Text style={styles.subtitle}>{subtitle}</Text>
        </View>
        <Badge label={status.label ?? formatDueLabel(homework.dueDate)} color={status.color} backgroundColor={status.bg} />
      </View>
      <View style={styles.progressRow}>
        <View style={styles.flex}>
          <ProgressBar value={progress} color={homework.status === 'late' ? colors.danger : colors.primary} height={6} />
        </View>
        <Text style={styles.count}>
          {homework.solvedCount}/{homework.questionCount} soru
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { gap: spacing.sm, paddingVertical: spacing.sm },
  top: { flexDirection: 'row', alignItems: 'flex-start', gap: spacing.sm },
  texts: { flex: 1, gap: 2 },
  title: { fontSize: 15, fontWeight: '600', color: colors.text },
  subtitle: { fontSize: 13, color: colors.textMuted },
  progressRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  flex: { flex: 1 },
  count: { fontSize: 12, color: colors.textMuted, minWidth: 64, textAlign: 'right' },
});

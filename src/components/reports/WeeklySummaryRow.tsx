/**
 * Sınıf özetinde bir öğrencinin haftası: ödev, soru, video, deneme. Dokununca öğrencinin haftalık raporu açılır.
 */
import { Ionicons } from '@expo/vector-icons';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Avatar } from '@/components/ui';
import { colors, radius, spacing } from '@/constants/theme';
import type { WeeklyReport } from '@/services/reports';
import { formatNet } from '@/utils/format';

function Chip({ icon, text, tone = 'neutral' }: { icon: keyof typeof Ionicons.glyphMap; text: string; tone?: 'neutral' | 'good' | 'bad' }) {
  const color = tone === 'good' ? colors.success : tone === 'bad' ? colors.danger : colors.textMuted;
  const bg = tone === 'good' ? colors.successSoft : tone === 'bad' ? colors.dangerSoft : colors.background;
  return (
    <View style={[styles.chip, { backgroundColor: bg }]}>
      <Ionicons name={icon} size={12} color={color} />
      <Text style={[styles.chipText, { color }]}>{text}</Text>
    </View>
  );
}

export function WeeklySummaryRow({ report, onPress }: { report: WeeklyReport; onPress: () => void }) {
  const hs = report.homeworkStats;
  const vs = report.videoStats;
  const last = report.exams.at(-1);
  const quiet = hs.total === 0 && vs.total === 0 && report.exams.length === 0;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${report.student.fullName} haftalık raporu`}
      onPress={onPress}
      style={({ pressed }) => [styles.row, pressed && styles.pressed]}
    >
      <Avatar name={report.student.fullName} size={40} />
      <View style={styles.body}>
        <Text style={styles.name} numberOfLines={1}>
          {report.student.fullName}
        </Text>
        {quiet ? (
          <Text style={styles.quiet}>Bu hafta ödev, video veya deneme yok</Text>
        ) : (
          <View style={styles.chips}>
            {hs.total > 0 && (
              <Chip icon="clipboard-outline" text={`Ödev ${hs.completed}/${hs.total}`} tone={hs.late ? 'bad' : hs.completed === hs.total ? 'good' : 'neutral'} />
            )}
            {hs.totalQuestions > 0 && <Chip icon="checkmark-done-outline" text={`${hs.solvedQuestions}/${hs.totalQuestions} soru`} />}
            {vs.total > 0 && <Chip icon="logo-youtube" text={`Video ${vs.watched}/${vs.total}`} tone={vs.watched === vs.total ? 'good' : 'neutral'} />}
            {last && (
              <Chip
                icon="stats-chart-outline"
                text={`${last.type} ${formatNet(last.totalNet)}${
                  last.previousNet != null ? ` (${last.totalNet >= last.previousNet ? '+' : '−'}${formatNet(Math.abs(last.totalNet - last.previousNet))})` : ''
                }`}
                tone={last.previousNet == null ? 'neutral' : last.totalNet >= last.previousNet ? 'good' : 'bad'}
              />
            )}
          </View>
        )}
      </View>
      <Ionicons name="chevron-forward" size={18} color={colors.textLight} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, paddingVertical: spacing.md },
  pressed: { opacity: 0.6 },
  body: { flex: 1, gap: 6 },
  name: { fontSize: 15, fontWeight: '600', color: colors.text },
  quiet: { fontSize: 12, color: colors.textLight },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  chip: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 8, paddingVertical: 3, borderRadius: radius.full },
  chipText: { fontSize: 12, fontWeight: '600' },
});

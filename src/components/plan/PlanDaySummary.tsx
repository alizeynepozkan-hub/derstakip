/**
 * Günün özeti: ders çalışma süresi, hedef soru ve yapılan görev sayısı.
 */
import { StyleSheet, Text, View } from 'react-native';

import { ProgressBar } from '@/components/ui';
import { colors, radius, spacing } from '@/constants/theme';
import type { PlanItem } from '@/types';
import { formatMinutes, summarizeDay } from '@/utils/plan';

export function PlanDaySummary({ items, showProgress }: { items: PlanItem[]; showProgress?: boolean }) {
  const s = summarizeDay(items);
  return (
    <View style={styles.wrapper}>
      <View style={styles.row}>
        <Stat value={s.studyMinutes ? formatMinutes(s.studyMinutes) : '—'} label="Ders çalışma" />
        <Stat value={s.questions ? String(s.questions) : '—'} label="Hedef soru" />
        <Stat value={`${s.done}/${s.checkable}`} label="Yapılan görev" />
      </View>
      {showProgress && s.checkable > 0 && <ProgressBar value={s.done / s.checkable} color={colors.success} />}
    </View>
  );
}

function Stat({ value, label }: { value: string; label: string }) {
  return (
    <View style={styles.stat}>
      <Text style={styles.value}>{value}</Text>
      <Text style={styles.label}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: { gap: spacing.sm },
  row: { flexDirection: 'row', gap: spacing.sm },
  stat: { flex: 1, paddingVertical: spacing.sm, paddingHorizontal: spacing.md, borderRadius: radius.md, backgroundColor: colors.background, gap: 2 },
  value: { fontSize: 16, fontWeight: '700', color: colors.text },
  label: { fontSize: 11, color: colors.textMuted },
});

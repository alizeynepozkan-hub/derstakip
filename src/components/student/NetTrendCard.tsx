/**
 * Panolarda son denemelerin (aynı türde, örn. TYT) toplam net gelişimini basit sütun grafikle gösterir.
 * Ders ders ayrıntılı grafik: components/exams/ExamProgressView.
 */
import { Ionicons } from '@expo/vector-icons';
import { StyleSheet, Text, View } from 'react-native';

import { Card } from '@/components/ui';
import { colors, radius, spacing, typography } from '@/constants/theme';
import type { ExamResult } from '@/types';
import { formatNet } from '@/utils/format';

const CHART_HEIGHT = 110;

export function NetTrendCard({ exams }: { exams: ExamResult[] }) {
  if (exams.length === 0) return null;
  const last = exams[exams.length - 1];
  const prev = exams[exams.length - 2];
  const diff = prev ? last.totalNet - prev.totalNet : 0;
  // En az 1: tüm netler 0 veya negatifse sıfıra bölmeyi önler; negatif netler 0 yüksekliğinde çizilir.
  const max = Math.max(1, ...exams.map((e) => e.totalNet));
  const up = diff >= 0;

  return (
    <Card style={styles.card}>
      <View style={styles.header}>
        <View>
          <Text style={typography.caption}>Son {last.type} denemesi</Text>
          <Text style={styles.net}>{formatNet(last.totalNet)} net</Text>
        </View>
        {prev && (
          <View style={[styles.diff, { backgroundColor: up ? colors.successSoft : colors.dangerSoft }]}>
            <Ionicons name={up ? 'trending-up' : 'trending-down'} size={14} color={up ? colors.success : colors.danger} />
            <Text style={[styles.diffText, { color: up ? colors.success : colors.danger }]}>
              {up ? '+' : ''}
              {formatNet(diff)}
            </Text>
          </View>
        )}
      </View>

      <View style={styles.chart}>
        {exams.map((exam, i) => {
          const isLast = i === exams.length - 1;
          return (
            <View key={exam.id} style={styles.barCol}>
              <Text style={[styles.barValue, isLast && styles.barValueActive]}>{formatNet(exam.totalNet)}</Text>
              <View
                style={[
                  styles.bar,
                  { height: Math.max(3, (Math.max(0, exam.totalNet) / max) * CHART_HEIGHT), backgroundColor: isLast ? colors.primary : colors.primarySoft },
                ]}
              />
              <Text style={styles.barLabel}>D{i + 1}</Text>
            </View>
          );
        })}
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  card: { gap: spacing.lg },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' },
  net: { fontSize: 22, fontWeight: '700', color: colors.text },
  diff: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: spacing.sm, paddingVertical: 4, borderRadius: radius.full },
  diffText: { fontSize: 13, fontWeight: '700' },
  chart: { flexDirection: 'row', alignItems: 'flex-end', gap: spacing.md },
  barCol: { flex: 1, alignItems: 'center', gap: 6 },
  bar: { width: '70%', borderRadius: radius.sm },
  barValue: { fontSize: 11, color: colors.textMuted },
  barValueActive: { color: colors.primary, fontWeight: '700' },
  barLabel: { fontSize: 12, color: colors.textMuted },
});

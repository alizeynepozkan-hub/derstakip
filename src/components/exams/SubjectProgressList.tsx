/**
 * Ders ders gelişim özeti: her dersin son neti, en yüksek neti ve ilk denemeye göre değişimi.
 * Bir derse dokunulunca grafik o derse geçer.
 */
import { Ionicons } from '@expo/vector-icons';
import { Fragment } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Divider } from '@/components/common';
import { ProgressBar } from '@/components/ui';
import { colors, spacing } from '@/constants/theme';
import type { Exam } from '@/types';
import { metricNet, type ProgressMetric } from '@/utils/exams';
import { formatNet } from '@/utils/format';

interface SubjectProgressListProps {
  exams: Exam[]; // Eskiden yeniye, aynı türde
  metrics: ProgressMetric[]; // Gösterilecek dersler
  selectedKey: string;
  onSelect: (key: string) => void;
}

export function SubjectProgressList({ exams, metrics, selectedKey, onSelect }: SubjectProgressListProps) {
  return (
    <View>
      {metrics.map((metric, i) => {
        const nets = exams.map((e) => metricNet(e, metric)).filter((n): n is number => n != null);
        const last = nets[nets.length - 1];
        const change = nets.length > 1 ? last - nets[0] : null;
        const selected = metric.key === selectedKey;
        return (
          <Fragment key={metric.key}>
            {i > 0 && <Divider />}
            <Pressable
              accessibilityRole="button"
              accessibilityState={{ selected }}
              onPress={() => onSelect(metric.key)}
              style={({ pressed }) => [styles.row, selected && styles.selected, pressed && styles.pressed]}
            >
              <View style={styles.info}>
                <Text style={[styles.name, selected && styles.selectedText]} numberOfLines={1}>
                  {metric.label}
                </Text>
                {last != null ? (
                  <ProgressBar value={Math.max(0, last) / metric.maxNet} height={5} color={selected ? colors.primary : colors.textLight} />
                ) : (
                  <Text style={styles.empty}>Sonuç yok</Text>
                )}
              </View>
              <View style={styles.values}>
                <Text style={styles.net}>
                  {last != null ? formatNet(Math.round(last * 100) / 100) : '—'}
                  <Text style={styles.max}> / {metric.maxNet}</Text>
                </Text>
                {change != null && (
                  <View style={styles.changeRow}>
                    {change !== 0 && (
                      <Ionicons name={change > 0 ? 'caret-up' : 'caret-down'} size={11} color={change > 0 ? colors.success : colors.danger} />
                    )}
                    <Text style={[styles.change, { color: change > 0 ? colors.success : change < 0 ? colors.danger : colors.textMuted }]}>
                      {change > 0 ? '+' : ''}
                      {formatNet(Math.round(change * 100) / 100)}
                    </Text>
                  </View>
                )}
              </View>
            </Pressable>
          </Fragment>
        );
      })}
      <Text style={styles.note}>Değişim: ilk denemeden son denemeye. Bir derse dokunarak grafiğini gör.</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, paddingVertical: spacing.sm, paddingHorizontal: spacing.xs, borderRadius: 8 },
  selected: { backgroundColor: colors.primarySoft },
  pressed: { opacity: 0.7 },
  info: { flex: 1, gap: 6 },
  name: { fontSize: 14, fontWeight: '600', color: colors.text },
  selectedText: { color: colors.primary },
  empty: { fontSize: 12, color: colors.textLight },
  values: { alignItems: 'flex-end', minWidth: 76 },
  net: { fontSize: 15, fontWeight: '700', color: colors.text },
  max: { fontSize: 12, fontWeight: '400', color: colors.textMuted },
  changeRow: { flexDirection: 'row', alignItems: 'center', gap: 2 },
  change: { fontSize: 12, fontWeight: '600' },
  note: { fontSize: 12, color: colors.textLight, marginTop: spacing.sm },
});

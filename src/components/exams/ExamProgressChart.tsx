/**
 * Net gelişim grafiği: her deneme bir sütun, yükseklik seçilen ders/testin en yüksek netine göre ölçeklenir
 * (örn. LGS Türkçe için 20). Üstte son net ve ilk/önceki denemeye göre değişim, altta ortalama ve en iyi net.
 * Çok sayıda denemede grafik yatay kaydırılır ve en yeni denemeler görünür açılır.
 * Harici grafik kütüphanesi kullanılmaz (Expo Go, iOS, Android ve web'de aynı çalışır).
 */
import { Ionicons } from '@expo/vector-icons';
import { useRef, type ComponentRef } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';

import { Card } from '@/components/ui';
import { colors, radius, spacing, typography } from '@/constants/theme';
import { formatNet, formatShortDate } from '@/utils/format';

export interface ChartPoint {
  id: string;
  name: string;
  date: string; // "YYYY-MM-DD"
  value: number;
}

interface ExamProgressChartProps {
  title: string;
  points: ChartPoint[]; // Eskiden yeniye
  maxNet: number;
}

const CHART_HEIGHT = 140;
const BAR_SLOT = 52;

function Change({ value, label }: { value: number; label: string }) {
  const up = value >= 0;
  const color = value === 0 ? colors.textMuted : up ? colors.success : colors.danger;
  const bg = value === 0 ? colors.background : up ? colors.successSoft : colors.dangerSoft;
  return (
    <View style={[styles.change, { backgroundColor: bg }]}>
      {value !== 0 && <Ionicons name={up ? 'trending-up' : 'trending-down'} size={14} color={color} />}
      <Text style={[styles.changeText, { color }]}>
        {up && value !== 0 ? '+' : ''}
        {formatNet(value)} {label}
      </Text>
    </View>
  );
}

export function ExamProgressChart({ title, points, maxNet }: ExamProgressChartProps) {
  const scrollRef = useRef<ComponentRef<typeof ScrollView>>(null);
  if (points.length === 0) return null;

  const last = points[points.length - 1];
  const prev = points[points.length - 2];
  const first = points[0];
  const average = points.reduce((s, p) => s + p.value, 0) / points.length;
  const best = Math.max(...points.map((p) => p.value));
  // Ölçek: dersin en yüksek neti; (negatif netler 0 yüksekliğinde gösterilir)
  const scale = Math.max(maxNet, best, 1);

  return (
    <Card style={styles.card}>
      <View style={styles.header}>
        <View style={styles.flex}>
          <Text style={typography.caption}>{title} · son deneme</Text>
          <Text style={styles.net}>
            {formatNet(last.value)} <Text style={styles.netMax}>/ {maxNet} net</Text>
          </Text>
        </View>
        <View style={styles.changes}>
          {prev && <Change value={last.value - prev.value} label="öncekine göre" />}
          {points.length > 2 && <Change value={last.value - first.value} label="ilk denemeye göre" />}
        </View>
      </View>

      <ScrollView
        ref={scrollRef}
        horizontal
        showsHorizontalScrollIndicator={false}
        onContentSizeChange={() => scrollRef.current?.scrollToEnd({ animated: false })}
        contentContainerStyle={styles.chart}
      >
        {points.map((p, i) => {
          const isLast = i === points.length - 1;
          return (
            <View key={p.id} style={[styles.barCol, { width: BAR_SLOT }]} accessibilityLabel={`${p.name}: ${formatNet(p.value)} net`}>
              <Text style={[styles.barValue, isLast && styles.barValueActive]}>{formatNet(p.value)}</Text>
              <View style={[styles.barTrack, { height: CHART_HEIGHT }]}>
                <View
                  style={[
                    styles.bar,
                    {
                      height: Math.max(3, (Math.max(0, p.value) / scale) * CHART_HEIGHT),
                      backgroundColor: isLast ? colors.primary : p.value < 0 ? colors.danger : colors.primarySoft,
                    },
                  ]}
                />
              </View>
              <Text style={styles.barLabel} numberOfLines={1}>
                {formatShortDate(p.date)}
              </Text>
            </View>
          );
        })}
      </ScrollView>

      <View style={styles.footer}>
        <View style={styles.stat}>
          <Text style={styles.statValue}>{points.length}</Text>
          <Text style={styles.statLabel}>deneme</Text>
        </View>
        <View style={styles.stat}>
          <Text style={styles.statValue}>{formatNet(Math.round(average * 100) / 100)}</Text>
          <Text style={styles.statLabel}>ortalama net</Text>
        </View>
        <View style={styles.stat}>
          <Text style={styles.statValue}>{formatNet(best)}</Text>
          <Text style={styles.statLabel}>en iyi net</Text>
        </View>
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  card: { gap: spacing.lg },
  flex: { flex: 1 },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', gap: spacing.sm },
  net: { fontSize: 24, fontWeight: '700', color: colors.text },
  netMax: { fontSize: 14, fontWeight: '500', color: colors.textMuted },
  changes: { alignItems: 'flex-end', gap: 4 },
  change: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: spacing.sm, paddingVertical: 3, borderRadius: radius.full },
  changeText: { fontSize: 12, fontWeight: '700' },
  chart: { flexGrow: 1, flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'center' },
  barCol: { alignItems: 'center', gap: 6 },
  barTrack: { width: '100%', justifyContent: 'flex-end', alignItems: 'center' },
  bar: { width: 26, borderRadius: radius.sm },
  barValue: { fontSize: 11, color: colors.textMuted },
  barValueActive: { color: colors.primary, fontWeight: '700' },
  barLabel: { fontSize: 11, color: colors.textMuted },
  footer: { flexDirection: 'row', borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.border, paddingTop: spacing.md },
  stat: { flex: 1, alignItems: 'center', gap: 2 },
  statValue: { fontSize: 16, fontWeight: '700', color: colors.text },
  statLabel: { fontSize: 12, color: colors.textMuted },
});

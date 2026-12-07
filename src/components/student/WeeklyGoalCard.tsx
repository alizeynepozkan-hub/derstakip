/**
 * Öğrencinin bu haftaki ödevlerinde çözdüğü soru sayısı ve tamamlanan ödevleri gösteren vurgulu kart.
 * "Bu hafta" = teslim tarihi bu Pazartesi ile Pazar arasında olan ödevler.
 */
import { StyleSheet, Text, View } from 'react-native';

import { colors, radius, spacing } from '@/constants/theme';

interface WeeklyGoalCardProps {
  solved: number;
  total: number;
  completedHomework: number;
  totalHomework: number;
}

export function WeeklyGoalCard({ solved, total, completedHomework, totalHomework }: WeeklyGoalCardProps) {
  const pct = total > 0 ? Math.min(100, Math.round((solved / total) * 100)) : 0;
  return (
    <View style={styles.card}>
      <View style={styles.top}>
        <View style={styles.texts}>
          <Text style={styles.caption}>Bu haftaki ödev soruları</Text>
          <Text style={styles.value}>
            {solved} <Text style={styles.goal}>/ {total}</Text>
          </Text>
        </View>
        <View style={styles.pctCircle}>
          <Text style={styles.pct}>%{pct}</Text>
        </View>
      </View>
      <View style={styles.track}>
        <View style={[styles.fill, { width: `${pct}%` }]} />
      </View>
      <Text style={styles.footer}>
        {totalHomework === 0
          ? 'Bu hafta teslim edilecek ödevin yok.'
          : `Bu hafta ${totalHomework} ödevden ${completedHomework} tanesini tamamladın.`}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { backgroundColor: colors.primary, borderRadius: radius.lg, padding: spacing.xl, gap: spacing.md },
  top: { flexDirection: 'row', alignItems: 'center' },
  texts: { flex: 1, gap: 2 },
  caption: { fontSize: 13, color: 'rgba(255,255,255,0.8)', fontWeight: '500' },
  value: { fontSize: 30, fontWeight: '700', color: colors.white },
  goal: { fontSize: 18, fontWeight: '500', color: 'rgba(255,255,255,0.7)' },
  pctCircle: { width: 58, height: 58, borderRadius: 29, backgroundColor: 'rgba(255,255,255,0.18)', alignItems: 'center', justifyContent: 'center' },
  pct: { fontSize: 16, fontWeight: '700', color: colors.white },
  track: { height: 8, borderRadius: radius.full, backgroundColor: 'rgba(255,255,255,0.25)', overflow: 'hidden' },
  fill: { height: '100%', backgroundColor: colors.white, borderRadius: radius.full },
  footer: { fontSize: 13, color: 'rgba(255,255,255,0.85)' },
});

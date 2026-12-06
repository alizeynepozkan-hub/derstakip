/**
 * Panolarda kullanılan küçük istatistik kartı (ikon + değer + açıklama).
 * İkiye ikilik ızgarada yan yana dizilecek şekilde tasarlandı.
 */
import { Ionicons } from '@expo/vector-icons';
import { StyleSheet, Text, View } from 'react-native';

import { colors, radius, spacing } from '@/constants/theme';

import { Card } from './Card';

interface StatCardProps {
  icon: keyof typeof Ionicons.glyphMap;
  label: string;
  value: string;
  tint?: string;
  tintSoft?: string;
}

export function StatCard({ icon, label, value, tint = colors.primary, tintSoft = colors.primarySoft }: StatCardProps) {
  return (
    <Card style={styles.card}>
      <View style={[styles.iconWrap, { backgroundColor: tintSoft }]}>
        <Ionicons name={icon} size={18} color={tint} />
      </View>
      <Text style={styles.value}>{value}</Text>
      <Text style={styles.label} numberOfLines={1}>
        {label}
      </Text>
    </Card>
  );
}

const styles = StyleSheet.create({
  card: { flexBasis: '47%', flexGrow: 1, gap: spacing.xs, padding: spacing.md + 2 },
  iconWrap: { width: 34, height: 34, borderRadius: radius.sm, alignItems: 'center', justifyContent: 'center', marginBottom: spacing.xs },
  value: { fontSize: 22, fontWeight: '700', color: colors.text },
  label: { fontSize: 13, color: colors.textMuted },
});

/**
 * Öğretmen panelindeki öğrenci listesi satırı: avatar, ad, sınıf/hedef ve son net.
 * onPress verilirse dokunulabilir olur ve sağda ok gösterilir (öğrenci detayına gider).
 */
import { Ionicons } from '@expo/vector-icons';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Avatar } from '@/components/ui';
import { colors, spacing } from '@/constants/theme';
import type { Student } from '@/types';
import { formatNet } from '@/utils/format';

/** "12. Sınıf · YKS - Sayısal"; ikisi de boşsa açıklama metni. */
export function studentMeta(student: Pick<Student, 'grade' | 'target'>): string {
  return [student.grade, student.target].filter((s) => s.trim()).join(' · ') || 'Sınıf ve hedef girilmedi';
}

export function StudentRow({ student, onPress }: { student: Student; onPress?: () => void }) {
  const content = (
    <>
      <Avatar name={student.fullName} size={40} />
      <View style={styles.info}>
        <Text style={styles.name} numberOfLines={1}>
          {student.fullName}
        </Text>
        <Text style={styles.meta} numberOfLines={1}>
          {studentMeta(student)}
        </Text>
      </View>
      <View style={styles.netBox}>
        <Text style={styles.net}>{formatNet(student.lastNet)}</Text>
        <Text style={styles.netLabel}>{student.lastExamType ? `son ${student.lastExamType}` : 'son net'}</Text>
      </View>
      {onPress && <Ionicons name="chevron-forward" size={18} color={colors.textLight} />}
    </>
  );

  if (!onPress) return <View style={styles.row}>{content}</View>;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${student.fullName} öğrenci detayı`}
      onPress={onPress}
      style={({ pressed }) => [styles.row, pressed && styles.pressed]}
    >
      {content}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, paddingVertical: spacing.sm },
  pressed: { opacity: 0.6 },
  info: { flex: 1, gap: 2 },
  name: { fontSize: 15, fontWeight: '600', color: colors.text },
  meta: { fontSize: 13, color: colors.textMuted },
  netBox: { alignItems: 'flex-end' },
  net: { fontSize: 16, fontWeight: '700', color: colors.primary },
  netLabel: { fontSize: 11, color: colors.textLight },
});

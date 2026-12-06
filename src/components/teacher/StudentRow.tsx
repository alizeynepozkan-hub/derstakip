/**
 * Öğretmen panelindeki öğrenci listesi satırı: avatar, ad, sınıf/hedef ve son net.
 */
import { StyleSheet, Text, View } from 'react-native';

import { Avatar } from '@/components/ui';
import { colors, spacing } from '@/constants/theme';
import type { Student } from '@/types';
import { formatNet } from '@/utils/format';

export function StudentRow({ student }: { student: Student }) {
  return (
    <View style={styles.row}>
      <Avatar name={student.fullName} size={40} />
      <View style={styles.info}>
        <Text style={styles.name}>{student.fullName}</Text>
        <Text style={styles.meta}>
          {student.grade} · {student.target}
        </Text>
      </View>
      <View style={styles.netBox}>
        <Text style={styles.net}>{formatNet(student.lastNet)}</Text>
        <Text style={styles.netLabel}>son net</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, paddingVertical: spacing.sm },
  info: { flex: 1, gap: 2 },
  name: { fontSize: 15, fontWeight: '600', color: colors.text },
  meta: { fontSize: 13, color: colors.textMuted },
  netBox: { alignItems: 'flex-end' },
  net: { fontSize: 16, fontWeight: '700', color: colors.primary },
  netLabel: { fontSize: 11, color: colors.textLight },
});

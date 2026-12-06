/**
 * Giriş ve kayıt ekranlarında "Öğretmen / Öğrenci" seçimi yapılan iki seçenekli kontrol.
 */
import { Ionicons } from '@expo/vector-icons';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { colors, radius, spacing } from '@/constants/theme';
import type { UserRole } from '@/types';

const OPTIONS: { value: UserRole; label: string; icon: keyof typeof Ionicons.glyphMap }[] = [
  { value: 'teacher', label: 'Öğretmen', icon: 'school-outline' },
  { value: 'student', label: 'Öğrenci', icon: 'book-outline' },
];

interface RoleSelectorProps {
  value: UserRole;
  onChange: (role: UserRole) => void;
}

export function RoleSelector({ value, onChange }: RoleSelectorProps) {
  return (
    <View style={styles.row} accessibilityRole="radiogroup">
      {OPTIONS.map((opt) => {
        const active = opt.value === value;
        return (
          <Pressable
            key={opt.value}
            accessibilityRole="radio"
            accessibilityState={{ selected: active }}
            onPress={() => onChange(opt.value)}
            style={[styles.option, active && styles.optionActive]}
          >
            <Ionicons name={opt.icon} size={18} color={active ? colors.primary : colors.textMuted} />
            <Text style={[styles.label, active && styles.labelActive]}>{opt.label}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: spacing.sm, backgroundColor: colors.background, padding: 4, borderRadius: radius.md },
  option: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.xs + 2,
    height: 44,
    borderRadius: radius.sm + 2,
    borderWidth: 1,
    borderColor: 'transparent',
  },
  optionActive: { backgroundColor: colors.surface, borderColor: colors.primary },
  label: { fontSize: 15, fontWeight: '600', color: colors.textMuted },
  labelActive: { color: colors.primary },
});

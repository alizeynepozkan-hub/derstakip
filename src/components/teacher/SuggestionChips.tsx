/**
 * Metin alanının altında hazır seçenekler (örn. "12. Sınıf"). Dokununca değer alana yazılır;
 * kullanıcı yine de alana istediği metni yazabilir.
 */
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { colors, radius, spacing } from '@/constants/theme';

interface SuggestionChipsProps {
  options: readonly string[];
  value: string;
  onSelect: (value: string) => void;
}

export function SuggestionChips({ options, value, onSelect }: SuggestionChipsProps) {
  return (
    <View style={styles.row}>
      {options.map((option) => {
        const selected = option === value.trim();
        return (
          <Pressable
            key={option}
            accessibilityRole="button"
            accessibilityState={{ selected }}
            onPress={() => onSelect(selected ? '' : option)}
            style={({ pressed }) => [styles.chip, selected && styles.selected, pressed && styles.pressed]}
          >
            <Text style={[styles.text, selected && styles.selectedText]}>{option}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm, marginTop: -spacing.xs },
  chip: {
    paddingHorizontal: spacing.md,
    paddingVertical: 6,
    borderRadius: radius.full,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  selected: { backgroundColor: colors.primarySoft, borderColor: colors.primary },
  pressed: { opacity: 0.7 },
  text: { fontSize: 13, color: colors.textMuted, fontWeight: '500' },
  selectedText: { color: colors.primary, fontWeight: '600' },
});

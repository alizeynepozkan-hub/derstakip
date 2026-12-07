/**
 * Liste üstündeki filtre sekmeleri (örn. "Bekleyen 3 · Geciken 1 · Tamamlanan 5 · Tümü").
 * Yatay kaydırılabilir; seçili sekme vurgulanır.
 */
import { Pressable, ScrollView, StyleSheet, Text } from 'react-native';

import { colors, radius, spacing } from '@/constants/theme';

export interface FilterTab<K extends string> {
  key: K;
  label: string;
  count?: number;
}

interface FilterTabsProps<K extends string> {
  tabs: FilterTab<K>[];
  value: K;
  onChange: (key: K) => void;
}

export function FilterTabs<K extends string>({ tabs, value, onChange }: FilterTabsProps<K>) {
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.row}>
      {tabs.map((tab) => {
        const selected = tab.key === value;
        return (
          <Pressable
            key={tab.key}
            accessibilityRole="tab"
            accessibilityState={{ selected }}
            onPress={() => onChange(tab.key)}
            style={({ pressed }) => [styles.tab, selected && styles.selected, pressed && styles.pressed]}
          >
            <Text style={[styles.label, selected && styles.selectedLabel]}>
              {tab.label}
              {tab.count != null ? ` ${tab.count}` : ''}
            </Text>
          </Pressable>
        );
      })}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  row: { gap: spacing.sm },
  tab: {
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
    borderRadius: radius.full,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  selected: { backgroundColor: colors.primary, borderColor: colors.primary },
  pressed: { opacity: 0.7 },
  label: { fontSize: 14, fontWeight: '600', color: colors.textMuted },
  selectedLabel: { color: colors.white },
});

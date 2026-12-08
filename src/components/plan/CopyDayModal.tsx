/**
 * Günü kopyala: seçili günün programını bu ve sonraki 2 haftanın istenen günlerine (hafta sonu dahil) kopyalar.
 * Hızlı seçimler: bu haftanın kalan günleri, hafta içi günler, hafta sonu.
 */
import { Ionicons } from '@expo/vector-icons';
import { useState } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, Switch, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { FormMessage } from '@/components/auth';
import { Button, Card } from '@/components/ui';
import { colors, radius, spacing, typography } from '@/constants/theme';
import { addDays, parseLocalDate, toDateString } from '@/utils/date';
import { formatLongDate, formatWeekRange } from '@/utils/format';

import { weekStartOf } from './WeekDayStrip';

const DAY_SHORT = ['Pzt', 'Sal', 'Çar', 'Per', 'Cum', 'Cmt', 'Paz'];
const WEEKS = 3;

interface CopyDayModalProps {
  sourceDate: string;
  blockCount: number;
  saving: boolean;
  error: string | null;
  onClose: () => void;
  onSubmit: (targets: string[], replace: boolean) => void;
}

export function CopyDayModal({ sourceDate, blockCount, saving, error, onClose, onSubmit }: CopyDayModalProps) {
  const monday = parseLocalDate(weekStartOf(sourceDate));
  const weeks = Array.from({ length: WEEKS }, (_, w) => Array.from({ length: 7 }, (_, d) => toDateString(addDays(monday, w * 7 + d))));
  const all = weeks.flat().filter((d) => d !== sourceDate);
  const [selected, setSelected] = useState<string[]>([]);
  const [replace, setReplace] = useState(true);
  const [localError, setLocalError] = useState<string | null>(null);

  const toggle = (day: string) => setSelected((prev) => (prev.includes(day) ? prev.filter((d) => d !== day) : [...prev, day]));
  const pick = (days: string[]) => setSelected(days.filter((d) => d !== sourceDate));
  const dayIndex = (d: string) => (parseLocalDate(d).getDay() + 6) % 7; // Pazartesi=0

  const quick = [
    { label: 'Bu haftanın kalanı', days: weeks[0].filter((d) => d > sourceDate) },
    { label: 'Gelecek hafta (7 gün)', days: weeks[1] },
    { label: 'Hafta içi (3 hafta)', days: all.filter((d) => d > sourceDate && dayIndex(d) < 5) },
    { label: 'Hafta sonları', days: all.filter((d) => d > sourceDate && dayIndex(d) >= 5) },
  ];

  const submit = () => {
    if (selected.length === 0) return setLocalError('En az bir gün seç.');
    setLocalError(null);
    onSubmit([...selected].sort(), replace);
  };

  return (
    <Modal visible animationType="slide" presentationStyle="pageSheet" onRequestClose={onClose}>
      <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>
        <View style={styles.header}>
          <View style={styles.flex}>
            <Text style={typography.heading}>Günü kopyala</Text>
            <Text style={typography.caption}>
              {formatLongDate(parseLocalDate(sourceDate))} · {blockCount} blok
            </Text>
          </View>
          <Pressable accessibilityRole="button" accessibilityLabel="Kapat" hitSlop={10} onPress={onClose}>
            <Ionicons name="close" size={26} color={colors.textMuted} />
          </Pressable>
        </View>
        <ScrollView contentContainerStyle={styles.content}>
          <Card style={styles.section}>
            <Text style={typography.label}>Hızlı seçim</Text>
            <View style={styles.chips}>
              {quick.map((q) => (
                <Pressable key={q.label} disabled={q.days.length === 0} onPress={() => pick(q.days)} style={({ pressed }) => [styles.quick, q.days.length === 0 && styles.disabled, pressed && styles.pressed]}>
                  <Text style={styles.quickText}>{q.label}</Text>
                </Pressable>
              ))}
              {selected.length > 0 && (
                <Pressable onPress={() => setSelected([])} style={({ pressed }) => [styles.quick, pressed && styles.pressed]}>
                  <Text style={[styles.quickText, styles.clearText]}>Temizle</Text>
                </Pressable>
              )}
            </View>
          </Card>

          {weeks.map((days) => (
            <Card key={days[0]} style={styles.section}>
              <Text style={typography.label}>{formatWeekRange(days[0], days[6])}</Text>
              <View style={styles.days}>
                {days.map((day, i) => {
                  const isSource = day === sourceDate;
                  const on = selected.includes(day);
                  return (
                    <Pressable
                      key={day}
                      accessibilityRole="checkbox"
                      accessibilityState={{ checked: on, disabled: isSource }}
                      disabled={isSource}
                      onPress={() => toggle(day)}
                      style={({ pressed }) => [styles.day, on && styles.dayOn, isSource && styles.daySource, pressed && styles.pressed]}
                    >
                      <Text style={[styles.dayName, on && styles.textOn]}>{DAY_SHORT[i]}</Text>
                      <Text style={[styles.dayNumber, on && styles.textOn]}>{parseLocalDate(day).getDate()}</Text>
                      {isSource && <Text style={styles.sourceText}>kaynak</Text>}
                    </Pressable>
                  );
                })}
              </View>
            </Card>
          ))}

          <Card style={styles.toggleRow}>
            <View style={styles.flex}>
              <Text style={styles.toggleTitle}>Seçilen günlerdeki programı değiştir</Text>
              <Text style={typography.caption}>{replace ? 'O günlerdeki eski bloklar silinir.' : 'Bloklar mevcut programın üstüne eklenir.'}</Text>
            </View>
            <Switch value={replace} onValueChange={setReplace} trackColor={{ true: colors.primary, false: colors.border }} thumbColor={colors.white} />
          </Card>

          {(localError || error) && <FormMessage type="error" text={(localError || error)!} />}
          <Button title={selected.length ? `${selected.length} Güne Kopyala` : 'Kopyala'} onPress={submit} loading={saving} />
        </ScrollView>
      </SafeAreaView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  header: { flexDirection: 'row', alignItems: 'center', padding: spacing.lg, paddingBottom: spacing.sm, gap: spacing.md },
  content: { padding: spacing.lg, gap: spacing.lg, paddingBottom: spacing.xxl },
  section: { gap: spacing.md },
  flex: { flex: 1, gap: 2 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  quick: { paddingHorizontal: spacing.md, paddingVertical: 6, borderRadius: radius.full, backgroundColor: colors.primarySoft },
  quickText: { fontSize: 13, fontWeight: '600', color: colors.primary },
  clearText: { color: colors.danger },
  disabled: { opacity: 0.4 },
  pressed: { opacity: 0.7 },
  days: { flexDirection: 'row', gap: 6 },
  day: { flex: 1, alignItems: 'center', paddingVertical: spacing.sm, borderRadius: radius.md, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.surface },
  dayOn: { backgroundColor: colors.primary, borderColor: colors.primary },
  daySource: { backgroundColor: colors.background, borderStyle: 'dashed' },
  dayName: { fontSize: 11, fontWeight: '600', color: colors.textMuted },
  dayNumber: { fontSize: 16, fontWeight: '700', color: colors.text },
  textOn: { color: colors.white },
  sourceText: { fontSize: 9, color: colors.textMuted },
  toggleRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  toggleTitle: { fontSize: 14, fontWeight: '600', color: colors.text },
});

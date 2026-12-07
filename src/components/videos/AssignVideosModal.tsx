/**
 * Seçilen videoları öğrencilere verme penceresi: öğrenci seçimi (birden fazla), isteğe bağlı not ve
 * son izleme tarihi. Öğrenciye daha önce verilmiş videolar tekrar verilmez (atlanır ve bildirilir).
 */
import { Ionicons } from '@expo/vector-icons';
import { useState } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, Switch, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { FormMessage } from '@/components/auth';
import { DatePickerField } from '@/components/common';
import { Avatar, Button, Card, TextField } from '@/components/ui';
import { colors, radius, spacing, typography } from '@/constants/theme';
import type { Student } from '@/types';
import { addDays, startOfDay, toDateString } from '@/utils/date';

export interface AssignOptions {
  studentIds: string[];
  note: string;
  dueDate: string | null;
}

interface AssignVideosModalProps {
  visible: boolean;
  videoCount: number;
  students: Student[];
  saving: boolean;
  error: string | null;
  onClose: () => void;
  onSubmit: (options: AssignOptions) => void;
}

export function AssignVideosModal({ visible, videoCount, students, saving, error, onClose, onSubmit }: AssignVideosModalProps) {
  const [selected, setSelected] = useState<string[]>([]);
  const [note, setNote] = useState('');
  const [hasDue, setHasDue] = useState(false);
  const [dueDate, setDueDate] = useState(toDateString(addDays(startOfDay(), 7)));
  const [studentError, setStudentError] = useState<string>();

  const allSelected = students.length > 0 && selected.length === students.length;
  const toggle = (id: string) => setSelected((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));

  const submit = () => {
    if (selected.length === 0) return setStudentError('En az bir öğrenci seç.');
    setStudentError(undefined);
    onSubmit({ studentIds: selected, note, dueDate: hasDue ? dueDate : null });
  };

  return (
    <Modal visible={visible} animationType="slide" presentationStyle="pageSheet" onRequestClose={onClose} transparent={false}>
      <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>
        <View style={styles.header}>
          <Text style={typography.heading}>{videoCount} videoyu öğrenciye ver</Text>
          <Pressable accessibilityRole="button" accessibilityLabel="Kapat" hitSlop={10} onPress={onClose}>
            <Ionicons name="close" size={26} color={colors.textMuted} />
          </Pressable>
        </View>
        <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
          {error && <FormMessage type="error" text={error} />}

          <Card style={styles.section}>
            <View style={styles.row}>
              <Text style={typography.label}>Öğrenciler</Text>
              <Pressable hitSlop={8} onPress={() => setSelected(allSelected ? [] : students.map((s) => s.id))}>
                <Text style={styles.link}>{allSelected ? 'Seçimi kaldır' : 'Tümünü seç'}</Text>
              </Pressable>
            </View>
            {students.length === 0 && <Text style={typography.caption}>Önce Öğrenciler sekmesinden öğrenci eklemelisin.</Text>}
            <View style={styles.chips}>
              {students.map((s) => {
                const on = selected.includes(s.id);
                return (
                  <Pressable
                    key={s.id}
                    accessibilityRole="checkbox"
                    accessibilityState={{ checked: on }}
                    onPress={() => toggle(s.id)}
                    style={({ pressed }) => [styles.chip, on && styles.chipOn, pressed && styles.pressed]}
                  >
                    <Avatar name={s.fullName} size={24} />
                    <Text style={[styles.chipText, on && styles.chipTextOn]}>{s.fullName}</Text>
                  </Pressable>
                );
              })}
            </View>
            {!!studentError && <Text style={styles.error}>{studentError}</Text>}
          </Card>

          <Card style={styles.section}>
            <TextField
              label="Öğrenciye not (isteğe bağlı)"
              placeholder="Örn: Not alarak izle, sonra 10 soru çöz."
              value={note}
              onChangeText={setNote}
              multiline
              maxLength={500}
              style={styles.noteInput}
            />
            <View style={styles.row}>
              <View style={styles.flex}>
                <Text style={styles.toggleText}>Son izleme tarihi</Text>
                <Text style={typography.caption}>Kapalıysa tarih sınırı yok</Text>
              </View>
              <Switch value={hasDue} onValueChange={setHasDue} trackColor={{ true: colors.primary, false: colors.border }} thumbColor={colors.white} />
            </View>
            {hasDue && <DatePickerField label="Son tarih" value={dueDate} onChange={setDueDate} />}
          </Card>

          <Button
            title={selected.length > 1 ? `${selected.length} Öğrenciye Ver` : 'Öğrenciye Ver'}
            onPress={submit}
            loading={saving}
            disabled={students.length === 0}
          />
        </ScrollView>
      </SafeAreaView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: spacing.lg, paddingBottom: spacing.sm },
  content: { padding: spacing.lg, gap: spacing.lg, paddingBottom: spacing.xxl },
  section: { gap: spacing.md },
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: spacing.md },
  flex: { flex: 1, gap: 2 },
  link: { fontSize: 13, fontWeight: '600', color: colors.primary },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs + 2,
    paddingLeft: 4,
    paddingRight: spacing.md,
    paddingVertical: 4,
    borderRadius: radius.full,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  chipOn: { backgroundColor: colors.primarySoft, borderColor: colors.primary },
  chipText: { fontSize: 14, color: colors.text, fontWeight: '500' },
  chipTextOn: { color: colors.primary, fontWeight: '600' },
  pressed: { opacity: 0.7 },
  error: { fontSize: 12, color: colors.danger },
  noteInput: { height: 80, paddingTop: spacing.md, textAlignVertical: 'top' },
  toggleText: { fontSize: 14, fontWeight: '600', color: colors.text },
});

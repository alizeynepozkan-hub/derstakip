/**
 * ÖDEV VER / DÜZENLE (/teacher/homework-form)
 * - Parametresiz: yeni ödev. Bir veya birden fazla öğrenci seçilir; her öğrenciye ayrı ödev kaydı açılır.
 *   ?studentId=<id> ile açılırsa o öğrenci önceden seçili gelir (öğrenci detay sayfasından).
 * - ?id=<ödev id>: mevcut ödevi düzenler veya siler. Öğrenci değiştirilemez.
 */
import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { FormMessage } from '@/components/auth';
import { DatePickerField, QueryState } from '@/components/common';
import { SuggestionChips } from '@/components/teacher';
import { Avatar, Button, Card, ProgressBar, Screen, TextField } from '@/components/ui';
import { colors, radius, spacing, typography } from '@/constants/theme';
import { useCreateHomework, useDeleteHomework, useHomework, useUpdateHomework } from '@/hooks/useHomework';
import { useStudents } from '@/hooks/useStudents';
import { toTurkishMessage } from '@/services/errors';
import type { Homework, Student } from '@/types';
import { confirmAction } from '@/utils/confirm';
import { addDays, startOfDay, toDateString } from '@/utils/date';

const SUBJECT_OPTIONS = ['Matematik', 'Geometri', 'Türkçe', 'Fizik', 'Kimya', 'Biyoloji', 'Tarih', 'Coğrafya', 'İngilizce'] as const;
const MAX_QUESTIONS = 10_000;

type Errors = Partial<Record<'students' | 'title' | 'subject' | 'questionCount', string>>;

export default function HomeworkFormScreen() {
  const { id, studentId } = useLocalSearchParams<{ id?: string; studentId?: string }>();
  const students = useStudents();
  const homework = useHomework(id);

  const isEdit = !!id;
  const loading = students.isLoading || (isEdit && homework.isLoading);
  const error = students.error ?? homework.error;

  if (!students.data || (isEdit && homework.data === undefined)) {
    return (
      <Screen edges={[]}>
        <QueryState
          isLoading={loading}
          error={error}
          onRetry={() => {
            students.refetch();
            if (isEdit) homework.refetch();
          }}
        />
      </Screen>
    );
  }

  if (isEdit && !homework.data) {
    return (
      <Screen edges={[]}>
        <Stack.Screen options={{ title: 'Ödev' }} />
        <FormMessage type="error" text="Bu ödev bulunamadı. Silinmiş olabilir." />
      </Screen>
    );
  }

  return <HomeworkForm homework={homework.data ?? undefined} students={students.data} initialStudentId={studentId} />;
}

interface HomeworkFormProps {
  homework?: Homework;
  students: Student[];
  initialStudentId?: string;
}

function HomeworkForm({ homework, students, initialStudentId }: HomeworkFormProps) {
  const router = useRouter();
  const isEdit = !!homework;
  const createHomework = useCreateHomework();
  const updateHomework = useUpdateHomework();
  const deleteHomework = useDeleteHomework();

  const [selected, setSelected] = useState<string[]>(() =>
    initialStudentId && students.some((s) => s.id === initialStudentId) ? [initialStudentId] : [],
  );
  const [title, setTitle] = useState(homework?.title ?? '');
  const [subject, setSubject] = useState(homework?.subject ?? '');
  const [dueDate, setDueDate] = useState(homework?.dueDate ?? toDateString(addDays(startOfDay(), 7)));
  const [questionCount, setQuestionCount] = useState(homework ? String(homework.questionCount) : '');
  const [errors, setErrors] = useState<Errors>({});
  const [formError, setFormError] = useState<string | null>(null);

  const saving = createHomework.isPending || updateHomework.isPending;
  const student = homework ? students.find((s) => s.id === homework.studentId) : undefined;

  const toggleStudent = (id: string) => setSelected((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  const allSelected = selected.length === students.length;

  const handleSubmit = async () => {
    const next: Errors = {};
    const count = Number(questionCount);
    if (!isEdit && selected.length === 0) next.students = 'En az bir öğrenci seç.';
    if (!title.trim()) next.title = 'Ödev başlığını yaz.';
    if (!subject.trim()) next.subject = 'Dersi yaz veya seç.';
    if (questionCount.trim() === '' || !Number.isInteger(count) || count < 0 || count > MAX_QUESTIONS) {
      next.questionCount = 'Soru sayısını yaz (soru yoksa 0).';
    } else if (homework && count < homework.solvedCount) {
      next.questionCount = `Öğrenci şimdiden ${homework.solvedCount} soru çözmüş; soru sayısı bundan az olamaz.`;
    }
    setErrors(next);
    setFormError(null);
    if (Object.keys(next).length) return;

    const input = { title, subject, dueDate, questionCount: count };
    try {
      if (homework) await updateHomework.mutateAsync({ id: homework.id, ...input });
      else await createHomework.mutateAsync({ studentIds: selected, ...input });
      router.back();
    } catch (e) {
      setFormError(toTurkishMessage(e));
    }
  };

  const handleDelete = async () => {
    if (!homework) return;
    const ok = await confirmAction('Ödevi sil', `"${homework.title}" ödevi kalıcı olarak silinecek. Öğrencinin girdiği ilerleme de silinir.`, 'Sil');
    if (!ok) return;
    setFormError(null);
    try {
      await deleteHomework.mutateAsync(homework.id);
      router.back();
    } catch (e) {
      setFormError(toTurkishMessage(e));
    }
  };

  if (!isEdit && students.length === 0) {
    return (
      <Screen edges={[]}>
        <Stack.Screen options={{ title: 'Ödev Ver' }} />
        <FormMessage type="info" text="Ödev verebilmek için önce öğrenci eklemelisin." />
        <Button title="Öğrenci Ekle" onPress={() => router.replace('/teacher/student-form')} />
      </Screen>
    );
  }

  return (
    <Screen edges={[]}>
      <Stack.Screen options={{ title: isEdit ? 'Ödevi Düzenle' : 'Ödev Ver' }} />

      {formError && <FormMessage type="error" text={formError} />}

      {homework ? (
        <Card style={styles.studentCard}>
          <View style={styles.studentRow}>
            <Avatar name={homework.studentName ?? student?.fullName ?? ''} size={40} />
            <View style={styles.flex}>
              <Text style={typography.subheading}>{homework.studentName ?? student?.fullName ?? 'Öğrenci'}</Text>
              <Text style={typography.caption}>
                {homework.completedAt ? 'Tamamlandı' : 'Henüz tamamlanmadı'} · {homework.solvedCount}/{homework.questionCount} soru
              </Text>
            </View>
          </View>
          <ProgressBar value={homework.questionCount ? homework.solvedCount / homework.questionCount : 0} height={6} />
        </Card>
      ) : (
        <Card style={styles.section}>
          <View style={styles.sectionHeader}>
            <Text style={typography.label}>Öğrenciler</Text>
            <Pressable hitSlop={8} onPress={() => setSelected(allSelected ? [] : students.map((s) => s.id))}>
              <Text style={styles.link}>{allSelected ? 'Seçimi kaldır' : 'Tümünü seç'}</Text>
            </Pressable>
          </View>
          <View style={styles.chips}>
            {students.map((s) => {
              const on = selected.includes(s.id);
              return (
                <Pressable
                  key={s.id}
                  accessibilityRole="checkbox"
                  accessibilityState={{ checked: on }}
                  onPress={() => toggleStudent(s.id)}
                  style={({ pressed }) => [styles.studentChip, on && styles.studentChipOn, pressed && styles.pressed]}
                >
                  <Avatar name={s.fullName} size={24} />
                  <Text style={[styles.studentChipText, on && styles.studentChipTextOn]}>{s.fullName}</Text>
                </Pressable>
              );
            })}
          </View>
          {!!errors.students && <Text style={styles.error}>{errors.students}</Text>}
        </Card>
      )}

      <Card style={styles.section}>
        <TextField label="Ödev başlığı" placeholder="Örn: Türev test 3" value={title} onChangeText={setTitle} error={errors.title} />

        <TextField label="Ders" placeholder="Örn: Matematik" value={subject} onChangeText={setSubject} error={errors.subject} />
        <SuggestionChips options={SUBJECT_OPTIONS} value={subject} onSelect={setSubject} />

        <TextField
          label="Soru sayısı"
          placeholder="Örn: 40"
          keyboardType="number-pad"
          value={questionCount}
          onChangeText={(t) => setQuestionCount(t.replace(/[^0-9]/g, ''))}
          error={errors.questionCount}
        />

        <DatePickerField label="Teslim tarihi" value={dueDate} onChange={setDueDate} />
      </Card>

      <View style={styles.actions}>
        <Button
          title={isEdit ? 'Kaydet' : selected.length > 1 ? `${selected.length} Öğrenciye Ödev Ver` : 'Ödev Ver'}
          onPress={handleSubmit}
          loading={saving}
        />
        {isEdit && <Button title="Ödevi Sil" variant="ghost" onPress={handleDelete} loading={deleteHomework.isPending} />}
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1, gap: 2 },
  section: { gap: spacing.lg },
  sectionHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  link: { fontSize: 13, fontWeight: '600', color: colors.primary },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm, marginTop: -spacing.sm },
  studentChip: {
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
  studentChipOn: { backgroundColor: colors.primarySoft, borderColor: colors.primary },
  studentChipText: { fontSize: 14, color: colors.text, fontWeight: '500' },
  studentChipTextOn: { color: colors.primary, fontWeight: '600' },
  pressed: { opacity: 0.7 },
  error: { fontSize: 12, color: colors.danger, marginTop: -spacing.sm },
  studentCard: { gap: spacing.md },
  studentRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  actions: { gap: spacing.sm },
});

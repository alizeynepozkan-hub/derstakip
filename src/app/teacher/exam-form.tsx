/**
 * DENEME GİR / DÜZENLE (/teacher/exam-form)
 * - Parametresiz veya ?studentId=<id>: yeni deneme. Öğrenci, sınav türü (LGS / TYT / AYT), ad, tarih seçilir;
 *   girilen testlerde her ders için doğru ve yanlış yazılır. Boş ve net anlık hesaplanır.
 * - ?id=<deneme id>: mevcut denemeyi düzenler veya siler.
 * Kayıt veri tabanındaki save_exam ile tek işlemde yapılır; net orada da aynı formülle hesaplanır
 * (LGS: 3 yanlış 1 doğruyu, TYT/AYT: 4 yanlış 1 doğruyu götürür) ve soru sayısı sınırları denetlenir.
 */
import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { Fragment, useMemo, useState } from 'react';
import { Pressable, StyleSheet, Switch, Text, View } from 'react-native';

import { FormMessage } from '@/components/auth';
import { DatePickerField, Divider, FilterTabs, PAST_DATE_OPTIONS, QueryState } from '@/components/common';
import { SubjectScoreHeader, SubjectScoreInput, scoreError, type ScoreText } from '@/components/exams';
import { Avatar, Button, Card, Screen, TextField } from '@/components/ui';
import { EXAMS, EXAM_TYPES, examSubjects, type ExamType } from '@/constants/exams';
import { colors, radius, spacing, typography } from '@/constants/theme';
import { useDeleteExam, useExam, useSaveExam } from '@/hooks/useExams';
import { useStudents } from '@/hooks/useStudents';
import { toTurkishMessage } from '@/services/errors';
import type { Exam, Student } from '@/types';
import { confirmAction } from '@/utils/confirm';
import { startOfDay, toDateString } from '@/utils/date';
import { calcNet } from '@/utils/exams';
import { formatNet } from '@/utils/format';

export default function ExamFormScreen() {
  const { id, studentId } = useLocalSearchParams<{ id?: string; studentId?: string }>();
  const students = useStudents();
  const exam = useExam(id);
  const isEdit = !!id;

  if (!students.data || (isEdit && exam.data === undefined)) {
    return (
      <Screen edges={[]}>
        <QueryState
          isLoading={students.isLoading || (isEdit && exam.isLoading)}
          error={students.error ?? exam.error}
          onRetry={() => {
            students.refetch();
            if (isEdit) exam.refetch();
          }}
        />
      </Screen>
    );
  }
  if (isEdit && !exam.data) {
    return (
      <Screen edges={[]}>
        <Stack.Screen options={{ title: 'Deneme' }} />
        <FormMessage type="error" text="Bu deneme bulunamadı. Silinmiş olabilir." />
      </Screen>
    );
  }
  return <ExamForm exam={exam.data ?? undefined} students={students.data} initialStudentId={studentId} />;
}

type Scores = Record<string, ScoreText>;

/** Öğrencinin hedefine göre AYT'de varsayılan testler (örn. "YKS - Sayısal" → Matematik + Fen). */
function defaultSections(type: ExamType, student?: Student): string[] {
  const def = EXAMS[type];
  if (!def.presets) return def.sections.map((s) => s.key);
  const target = student?.target.toLocaleLowerCase('tr-TR') ?? '';
  const preset = def.presets.find((p) => target.includes(p.label.toLocaleLowerCase('tr-TR')));
  return preset?.sections ?? [];
}

function scoresFromExam(exam: Exam): Scores {
  return Object.fromEntries(exam.results.map((r) => [r.subjectKey, { correct: String(r.correct), wrong: String(r.wrong) }]));
}

function sectionsFromExam(exam: Exam): string[] {
  const keys = new Set(exam.results.map((r) => r.subjectKey));
  return EXAMS[exam.type].sections.filter((s) => s.subjects.some((x) => keys.has(x.key))).map((s) => s.key);
}

const num = (s: string | undefined) => (s ? Number(s) : 0);

function ExamForm({ exam, students, initialStudentId }: { exam?: Exam; students: Student[]; initialStudentId?: string }) {
  const router = useRouter();
  const saveExam = useSaveExam();
  const deleteExam = useDeleteExam();
  const isEdit = !!exam;

  const [studentId, setStudentId] = useState<string | undefined>(
    exam?.studentId ?? (students.some((s) => s.id === initialStudentId) ? initialStudentId : students.length === 1 ? students[0].id : undefined),
  );
  const student = students.find((s) => s.id === studentId);
  const [type, setType] = useState<ExamType>(exam?.type ?? (student?.target.toLocaleUpperCase('tr-TR').includes('LGS') ? 'LGS' : 'TYT'));
  const [name, setName] = useState(exam?.name ?? '');
  const [date, setDate] = useState(exam?.date ?? toDateString(startOfDay()));
  const [sections, setSections] = useState<string[]>(exam ? sectionsFromExam(exam) : defaultSections(type, student));
  const [scores, setScores] = useState<Scores>(exam ? scoresFromExam(exam) : {});
  const [errors, setErrors] = useState<Partial<Record<'student' | 'name' | 'sections', string>>>({});
  const [formError, setFormError] = useState<string | null>(null);

  const def = EXAMS[type];
  const today = toDateString(startOfDay());

  const changeType = (next: ExamType) => {
    if (next === type) return;
    setType(next);
    setSections(defaultSections(next, student));
    setScores({}); // Ders anahtarları türler arasında farklı anlam taşıyabilir; sonuçlar sıfırlanır.
  };

  const changeStudent = (id: string) => {
    setStudentId(id);
    if (!isEdit && EXAMS[type].presets) setSections(defaultSections(type, students.find((s) => s.id === id)));
  };

  const toggleSection = (key: string) => setSections((prev) => (prev.includes(key) ? prev.filter((k) => k !== key) : [...prev, key]));

  const enabledSubjects = useMemo(
    () => def.sections.filter((s) => sections.includes(s.key)).flatMap((s) => s.subjects),
    [def, sections],
  );
  const rowErrors = enabledSubjects.some((s) => scoreError(s, scores[s.key] ?? { correct: '', wrong: '' }));
  const totalNet = enabledSubjects.reduce((sum, s) => sum + calcNet(type, num(scores[s.key]?.correct), num(scores[s.key]?.wrong)), 0);
  const totalQuestions = enabledSubjects.reduce((sum, s) => sum + s.questionCount, 0);

  const handleSave = async () => {
    const next: typeof errors = {};
    if (!studentId) next.student = 'Öğrenci seç.';
    if (!name.trim()) next.name = 'Deneme adını yaz (örn. yayın adı ve numarası).';
    if (enabledSubjects.length === 0) next.sections = 'En az bir test seç.';
    setErrors(next);
    setFormError(null);
    if (Object.keys(next).length) return;
    if (rowErrors) {
      setFormError('Kırmızı işaretli derslerde doğru + yanlış sayısı soru sayısını aşıyor.');
      return;
    }
    if (date > today) {
      setFormError('Deneme tarihi ileri bir tarih olamaz.');
      return;
    }

    try {
      await saveExam.mutateAsync({
        id: exam?.id,
        studentId: studentId!,
        type,
        name,
        date,
        results: enabledSubjects.map((s) => ({ subjectKey: s.key, correct: num(scores[s.key]?.correct), wrong: num(scores[s.key]?.wrong) })),
      });
      if (isEdit) router.back();
      // Yeni denemeden sonra öğrencinin deneme gelişimi sayfası açılır.
      else router.replace({ pathname: '/teacher/exams/[studentId]', params: { studentId: studentId! } });
    } catch (e) {
      setFormError(toTurkishMessage(e));
    }
  };

  const handleDelete = async () => {
    if (!exam) return;
    const ok = await confirmAction('Denemeyi sil', `"${exam.name}" ve tüm ders sonuçları kalıcı olarak silinecek.`, 'Sil');
    if (!ok) return;
    setFormError(null);
    try {
      await deleteExam.mutateAsync(exam.id);
      router.back();
    } catch (e) {
      setFormError(toTurkishMessage(e));
    }
  };

  if (students.length === 0) {
    return (
      <Screen edges={[]}>
        <Stack.Screen options={{ title: 'Deneme Gir' }} />
        <FormMessage type="info" text="Deneme sonucu girebilmek için önce öğrenci eklemelisin." />
        <Button title="Öğrenci Ekle" onPress={() => router.replace('/teacher/student-form')} />
      </Screen>
    );
  }

  return (
    <Screen edges={[]}>
      <Stack.Screen options={{ title: isEdit ? 'Denemeyi Düzenle' : 'Deneme Gir' }} />
      {formError && <FormMessage type="error" text={formError} />}

      {/* Öğrenci */}
      <Card style={styles.section}>
        <Text style={typography.label}>Öğrenci</Text>
        {isEdit || (!!initialStudentId && studentId === initialStudentId) ? (
          <View style={styles.studentRow}>
            <Avatar name={student?.fullName ?? ''} size={36} />
            <Text style={typography.subheading}>{student?.fullName ?? 'Öğrenci'}</Text>
          </View>
        ) : (
          <View style={styles.chips}>
            {students.map((s) => {
              const on = s.id === studentId;
              return (
                <Pressable
                  key={s.id}
                  accessibilityRole="radio"
                  accessibilityState={{ selected: on }}
                  onPress={() => changeStudent(s.id)}
                  style={({ pressed }) => [styles.chip, on && styles.chipOn, pressed && styles.pressed]}
                >
                  <Avatar name={s.fullName} size={24} />
                  <Text style={[styles.chipText, on && styles.chipTextOn]}>{s.fullName}</Text>
                </Pressable>
              );
            })}
          </View>
        )}
        {!!errors.student && <Text style={styles.error}>{errors.student}</Text>}
      </Card>

      {/* Sınav bilgisi */}
      <Card style={styles.section}>
        <Text style={typography.label}>Sınav türü</Text>
        <FilterTabs<ExamType> value={type} onChange={changeType} tabs={EXAM_TYPES.map((t) => ({ key: t, label: t }))} />
        <Text style={typography.caption}>
          {def.description} · {def.wrongPerCorrect} yanlış 1 doğruyu götürür
        </Text>
        <TextField label="Deneme adı" placeholder={`Örn: Özdebir ${type} 3`} value={name} onChangeText={setName} error={errors.name} />
        <DatePickerField
          label="Deneme tarihi"
          value={date}
          onChange={setDate}
          quickOptions={PAST_DATE_OPTIONS}
          showRelative={false}
          maxDate={today}
        />
      </Card>

      {/* Test seçimi */}
      <Card style={styles.section}>
        <View style={styles.sectionHeader}>
          <Text style={typography.label}>Girilen testler</Text>
          <Pressable
            hitSlop={8}
            onPress={() => setSections(sections.length === def.sections.length ? [] : def.sections.map((s) => s.key))}
          >
            <Text style={styles.link}>{sections.length === def.sections.length ? 'Hiçbiri' : 'Tümü'}</Text>
          </Pressable>
        </View>
        {def.presets && (
          <View style={styles.chips}>
            {def.presets.map((p) => {
              const on = p.sections.length === sections.length && p.sections.every((k) => sections.includes(k));
              return (
                <Pressable
                  key={p.label}
                  onPress={() => setSections(p.sections)}
                  style={({ pressed }) => [styles.presetChip, on && styles.chipOn, pressed && styles.pressed]}
                >
                  <Text style={[styles.chipText, on && styles.chipTextOn]}>{p.label}</Text>
                </Pressable>
              );
            })}
          </View>
        )}
        {def.sections.map((s) => (
          <View key={s.key} style={styles.toggleRow}>
            <View style={styles.flex}>
              <Text style={styles.toggleName}>{s.name}</Text>
              <Text style={typography.caption}>
                {s.subjects.reduce((n, x) => n + x.questionCount, 0)} soru
                {s.subjects.length > 1 ? ` · ${s.subjects.map((x) => x.shortName).join(', ')}` : ''}
              </Text>
            </View>
            <Switch
              value={sections.includes(s.key)}
              onValueChange={() => toggleSection(s.key)}
              trackColor={{ true: colors.primary, false: colors.border }}
              thumbColor={colors.white}
              accessibilityLabel={`${s.name} testi`}
            />
          </View>
        ))}
        {!!errors.sections && <Text style={styles.error}>{errors.sections}</Text>}
        <Text style={typography.caption}>Branş denemelerinde sadece çözülen testleri seç. Seçilmeyen testler nete katılmaz.</Text>
      </Card>

      {/* Ders sonuçları */}
      {def.sections
        .filter((s) => sections.includes(s.key))
        .map((section) => {
          const sectionNet = section.subjects.reduce(
            (sum, x) => sum + calcNet(type, num(scores[x.key]?.correct), num(scores[x.key]?.wrong)),
            0,
          );
          return (
            <Card key={section.key} style={styles.section}>
              <View style={styles.sectionHeader}>
                <Text style={typography.subheading}>{section.name}</Text>
                <Text style={styles.sectionNet}>{formatNet(Math.round(sectionNet * 100) / 100)} net</Text>
              </View>
              <SubjectScoreHeader />
              {section.subjects.map((subject, i) => (
                <Fragment key={subject.key}>
                  {i > 0 && <Divider />}
                  <SubjectScoreInput
                    type={type}
                    subject={subject}
                    value={scores[subject.key] ?? { correct: '', wrong: '' }}
                    onChange={(v) => setScores((prev) => ({ ...prev, [subject.key]: v }))}
                  />
                </Fragment>
              ))}
            </Card>
          );
        })}

      {enabledSubjects.length > 0 && (
        <Card style={styles.totalCard}>
          <View style={styles.flex}>
            <Text style={styles.totalLabel}>Toplam net</Text>
            <Text style={styles.totalHint}>
              {enabledSubjects.length === examSubjects(type).length ? `${totalQuestions} soru` : `${totalQuestions} soruluk kısım girildi`}
            </Text>
          </View>
          <Text style={styles.totalNet}>{rowErrors ? '—' : formatNet(Math.round(totalNet * 100) / 100)}</Text>
        </Card>
      )}

      <View style={styles.actions}>
        <Button title={isEdit ? 'Kaydet' : 'Denemeyi Kaydet'} onPress={handleSave} loading={saveExam.isPending} />
        {isEdit && <Button title="Denemeyi Sil" variant="ghost" onPress={handleDelete} loading={deleteExam.isPending} />}
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1, gap: 2 },
  section: { gap: spacing.md },
  sectionHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  sectionNet: { fontSize: 15, fontWeight: '700', color: colors.primary },
  link: { fontSize: 13, fontWeight: '600', color: colors.primary },
  studentRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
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
  presetChip: {
    paddingHorizontal: spacing.md,
    paddingVertical: 6,
    borderRadius: radius.full,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  chipOn: { backgroundColor: colors.primarySoft, borderColor: colors.primary },
  chipText: { fontSize: 14, color: colors.text, fontWeight: '500' },
  chipTextOn: { color: colors.primary, fontWeight: '600' },
  pressed: { opacity: 0.7 },
  toggleRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  toggleName: { fontSize: 14, fontWeight: '600', color: colors.text },
  error: { fontSize: 12, color: colors.danger },
  totalCard: { flexDirection: 'row', alignItems: 'center', backgroundColor: colors.primarySoft, borderColor: colors.primary },
  totalLabel: { fontSize: 15, fontWeight: '700', color: colors.primary },
  totalHint: { fontSize: 12, color: colors.textMuted },
  totalNet: { fontSize: 28, fontWeight: '700', color: colors.primary },
  actions: { gap: spacing.sm },
});


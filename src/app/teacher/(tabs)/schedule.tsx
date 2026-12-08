/**
 * PROGRAM (/teacher/schedule?studentId=...)
 * Öğretmen öğrencisini seçer, haftanın herhangi bir gününü (hafta sonu dahil) seçer ve saat saat program yapar:
 * her blokta farklı ders / konu / alt konu / soru sayısı ya da okul, dinlenme, yemek gibi bloklar.
 * - Boş güne tek dokunuşla hafta içi / hafta sonu iskeleti eklenir.
 * - Hazırlanan gün başka günlere kopyalanır.
 * - Günlük veya haftalık program PDF olarak paylaşılır.
 * Seçili öğrenci adres parametresinde tutulur; öğrenci sayfasındaki "Program Yap" butonu doğrudan o öğrenciyi açar.
 */
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Fragment, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { FormMessage } from '@/components/auth';
import { Divider, InlineEmpty, QueryState } from '@/components/common';
import { CopyDayModal, PlanDaySummary, PlanItemEditor, PlanItemRow, WeekDayStrip, todayString, weekStartOf } from '@/components/plan';
import { Avatar, Button, Card, Screen } from '@/components/ui';
import { PLAN_TEMPLATES } from '@/constants/plan';
import { colors, radius, spacing, typography } from '@/constants/theme';
import { defaultExamFor } from '@/constants/topics';
import { useAuth } from '@/context/AuthContext';
import {
  useApplyPlanTemplate,
  useClearPlanDay,
  useCopyPlanDay,
  useCreatePlanItem,
  useDeletePlanItem,
  usePlanWeek,
  useUpdatePlanItem,
} from '@/hooks/usePlans';
import { useStudents } from '@/hooks/useStudents';
import { exportPdf } from '@/lib/pdf';
import { toTurkishMessage } from '@/services/errors';
import type { PlanItemInput } from '@/services/plans';
import type { PlanItem } from '@/types';
import { confirmAction } from '@/utils/confirm';
import { parseLocalDate } from '@/utils/date';
import { formatLongDate } from '@/utils/format';
import { buildDayPlanHtml, buildWeekPlanHtml } from '@/utils/planHtml';
import { sortPlanItems, suggestNextStart } from '@/utils/plan';

type EditorState = { item?: PlanItem; key: number };

export default function TeacherScheduleScreen() {
  const router = useRouter();
  const { user } = useAuth();
  const params = useLocalSearchParams<{ studentId?: string }>();
  const students = useStudents();
  const student = students.data?.find((s) => s.id === params.studentId) ?? students.data?.[0];

  const [date, setDate] = useState(todayString);
  const weekStart = weekStartOf(date);
  const week = usePlanWeek(student?.id, weekStart);
  const weekItems = week.data ?? [];
  const dayItems = sortPlanItems(weekItems.filter((it) => it.date === date));
  const counts: Record<string, number> = {};
  for (const it of weekItems) counts[it.date] = (counts[it.date] ?? 0) + 1;

  const [editor, setEditor] = useState<EditorState | null>(null);
  const [editorError, setEditorError] = useState<string | null>(null);
  const [copyOpen, setCopyOpen] = useState(false);
  const [copyError, setCopyError] = useState<string | null>(null);
  const [message, setMessage] = useState<{ type: 'info' | 'error'; text: string } | null>(null);
  const [pdfBusy, setPdfBusy] = useState<'day' | 'week' | null>(null);

  const createItem = useCreatePlanItem();
  const updateItem = useUpdatePlanItem();
  const deleteItem = useDeletePlanItem();
  const clearDay = useClearPlanDay();
  const applyTemplate = useApplyPlanTemplate();
  const copyDay = useCopyPlanDay();

  const dateLabel = formatLongDate(parseLocalDate(date));
  const isWeekend = parseLocalDate(date).getDay() % 6 === 0;
  const templates = isWeekend ? [...PLAN_TEMPLATES].reverse() : PLAN_TEMPLATES;

  const selectStudent = (id: string) => {
    setMessage(null);
    router.setParams({ studentId: id });
  };
  const selectDate = (d: string) => {
    setMessage(null);
    setDate(d);
  };

  const openEditor = (item?: PlanItem) => {
    setEditorError(null);
    setEditor({ item, key: Date.now() });
  };

  const save = (input: PlanItemInput) => {
    if (!student || !editor) return;
    setEditorError(null);
    const onError = (e: unknown) => setEditorError(toTurkishMessage(e));
    const onSuccess = () => setEditor(null);
    if (editor.item) updateItem.mutate({ id: editor.item.id, input }, { onSuccess, onError });
    else createItem.mutate({ studentId: student.id, date, input }, { onSuccess, onError });
  };

  const remove = async () => {
    if (!editor?.item) return;
    if (!(await confirmAction('Blok silinsin mi?', 'Bu blok programdan kaldırılacak.', 'Sil'))) return;
    deleteItem.mutate(editor.item.id, { onSuccess: () => setEditor(null), onError: (e) => setEditorError(toTurkishMessage(e)) });
  };

  const handleClearDay = async () => {
    if (!student) return;
    if (!(await confirmAction('Gün temizlensin mi?', `${dateLabel} günündeki ${dayItems.length} blok silinecek.`, 'Temizle'))) return;
    clearDay.mutate(
      { studentId: student.id, date },
      { onSuccess: () => setMessage({ type: 'info', text: 'Günün programı temizlendi.' }), onError: (e) => setMessage({ type: 'error', text: toTurkishMessage(e) }) },
    );
  };

  const handleTemplate = (key: string) => {
    const template = PLAN_TEMPLATES.find((t) => t.key === key);
    if (!student || !template) return;
    setMessage(null);
    applyTemplate.mutate({ studentId: student.id, date, template }, { onError: (e) => setMessage({ type: 'error', text: toTurkishMessage(e) }) });
  };

  const openCopy = () => {
    setCopyError(null);
    setCopyOpen(true);
  };

  const handleCopy = (targets: string[], replace: boolean) => {
    if (!student) return;
    setCopyError(null);
    copyDay.mutate(
      { studentId: student.id, from: date, to: targets, replace },
      {
        onSuccess: () => {
          setCopyOpen(false);
          setMessage({ type: 'info', text: `Program ${targets.length} güne kopyalandı.` });
        },
        onError: (e) => setCopyError(toTurkishMessage(e)),
      },
    );
  };

  const handlePdf = async (scope: 'day' | 'week') => {
    if (!student) return;
    setMessage(null);
    setPdfBusy(scope);
    try {
      const teacherName = user?.fullName ?? '';
      const html =
        scope === 'day'
          ? buildDayPlanHtml(dayItems, date, student.fullName, teacherName)
          : buildWeekPlanHtml(weekItems, weekStart, student.fullName, teacherName);
      await exportPdf(html, scope === 'day' ? 'Günlük program' : 'Haftalık program');
    } catch (e) {
      setMessage({ type: 'error', text: toTurkishMessage(e) });
    } finally {
      setPdfBusy(null);
    }
  };

  const refresh = () => {
    students.refetch();
    week.refetch();
  };

  return (
    <Screen onRefresh={refresh} refreshing={week.isRefetching}>
      <View style={styles.headerText}>
        <Text style={typography.title}>Program</Text>
        <Text style={typography.caption}>Öğrencini seç, günü seç, saat saat ders ve konu planla.</Text>
      </View>

      <QueryState isLoading={students.isLoading} error={!students.data ? students.error : null} onRetry={students.refetch} />

      {students.data && students.data.length === 0 && (
        <Card>
          <InlineEmpty icon="person-add-outline" text="Program yapabilmek için önce Öğrenciler sekmesinden öğrenci ekle." />
        </Card>
      )}

      {student && (
        <>
          {/* Öğrenci seçimi */}
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.students}>
            {students.data!.map((s) => {
              const on = s.id === student.id;
              return (
                <Pressable
                  key={s.id}
                  accessibilityRole="radio"
                  accessibilityState={{ selected: on }}
                  onPress={() => selectStudent(s.id)}
                  style={({ pressed }) => [styles.studentChip, on && styles.studentChipOn, pressed && styles.pressed]}
                >
                  <Avatar name={s.fullName} size={26} />
                  <Text style={[styles.studentName, on && styles.studentNameOn]}>{s.fullName}</Text>
                </Pressable>
              );
            })}
          </ScrollView>

          <Card>
            <WeekDayStrip selected={date} onSelect={selectDate} counts={counts} />
          </Card>

          {message && <FormMessage type={message.type} text={message.text} />}

          <Card style={styles.dayCard}>
            <View style={styles.dayHeader}>
              <View style={styles.flex}>
                <Text style={typography.heading}>{dateLabel}</Text>
                <Text style={typography.caption}>
                  {student.fullName}
                  {student.target ? ` · ${student.target}` : ''}
                </Text>
              </View>
              <Button title="+ Blok" onPress={() => openEditor()} style={styles.addButton} />
            </View>

            <QueryState isLoading={week.isLoading} error={!week.data ? week.error : null} onRetry={week.refetch} />

            {week.data && dayItems.length > 0 && (
              <>
                <PlanDaySummary items={dayItems} />
                <View>
                  {dayItems.map((it, i) => (
                    <Fragment key={it.id}>
                      {i > 0 && <Divider />}
                      <PlanItemRow item={it} onPress={() => openEditor(it)} showDoneState />
                    </Fragment>
                  ))}
                </View>
              </>
            )}

            {week.data && dayItems.length === 0 && (
              <View style={styles.emptyDay}>
                <InlineEmpty icon="calendar-clear-outline" text="Bu gün için program yok. Blok ekle ya da hazır iskeletle başla." />
                {templates.map((t) => (
                  <Pressable
                    key={t.key}
                    accessibilityRole="button"
                    disabled={applyTemplate.isPending}
                    onPress={() => handleTemplate(t.key)}
                    style={({ pressed }) => [styles.template, pressed && styles.pressed]}
                  >
                    <Text style={styles.templateTitle}>+ {t.label}</Text>
                    <Text style={typography.caption}>{t.description}</Text>
                  </Pressable>
                ))}
              </View>
            )}
          </Card>

          {dayItems.length > 0 && (
            <View style={styles.actions}>
              <Button title="Günü Başka Günlere Kopyala" variant="secondary" onPress={openCopy} />
              <View style={styles.actionRow}>
                <Button title="Günlük PDF" variant="secondary" onPress={() => handlePdf('day')} loading={pdfBusy === 'day'} style={styles.flexButton} />
                <Button title="Haftalık PDF" variant="secondary" onPress={() => handlePdf('week')} loading={pdfBusy === 'week'} style={styles.flexButton} />
              </View>
              <Button title="Günü Temizle" variant="ghost" onPress={handleClearDay} loading={clearDay.isPending} />
            </View>
          )}
          {dayItems.length === 0 && weekItems.length > 0 && (
            <Button title="Haftalık PDF" variant="secondary" onPress={() => handlePdf('week')} loading={pdfBusy === 'week'} />
          )}
          <Text style={[typography.caption, styles.center]}>
            Öğrencin programı kendi Program sekmesinde görür ve bitirdiği görevleri işaretler; işaretlenenler burada ✓ ile görünür.
          </Text>
        </>
      )}

      {editor && student && (
        <PlanItemEditor
          key={editor.key}
          item={editor.item}
          dateLabel={`${student.fullName} · ${dateLabel}`}
          dayItems={dayItems}
          defaultExam={defaultExamFor(student)}
          defaultStart={suggestNextStart(dayItems)}
          saving={createItem.isPending || updateItem.isPending}
          deleting={deleteItem.isPending}
          error={editorError}
          onClose={() => setEditor(null)}
          onSave={save}
          onDelete={editor.item ? remove : undefined}
        />
      )}

      {copyOpen && (
        <CopyDayModal
          sourceDate={date}
          blockCount={dayItems.length}
          saving={copyDay.isPending}
          error={copyError}
          onClose={() => setCopyOpen(false)}
          onSubmit={handleCopy}
        />
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  headerText: { gap: 2 },
  flex: { flex: 1, gap: 2 },
  center: { textAlign: 'center' },
  pressed: { opacity: 0.7 },
  students: { gap: spacing.sm },
  studentChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingLeft: 4,
    paddingRight: spacing.md,
    paddingVertical: 4,
    borderRadius: radius.full,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  studentChipOn: { borderColor: colors.primary, backgroundColor: colors.primarySoft },
  studentName: { fontSize: 14, fontWeight: '500', color: colors.text },
  studentNameOn: { color: colors.primary, fontWeight: '700' },
  dayCard: { gap: spacing.md },
  dayHeader: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  addButton: { height: 40, paddingHorizontal: spacing.lg },
  emptyDay: { gap: spacing.sm },
  template: { padding: spacing.md, borderRadius: radius.md, borderWidth: 1, borderStyle: 'dashed', borderColor: colors.primary, gap: 2 },
  templateTitle: { fontSize: 14, fontWeight: '700', color: colors.primary },
  actions: { gap: spacing.sm },
  actionRow: { flexDirection: 'row', gap: spacing.sm },
  flexButton: { flex: 1, paddingHorizontal: spacing.sm },
});

/**
 * RAPORLAR (/teacher/reports)
 * - Haftalık Rapor: hafta seçimi, tüm öğrencilerin haftalık özeti (ödev, soru, video, deneme), sınıf özeti PDF'i.
 *   Öğrenciye dokununca o öğrencinin ayrıntılı haftalık raporu ve PDF'i açılır.
 * - Deneme Takibi: öğrencilerin son netleri; öğrenciye dokununca ders ders gelişim grafiği.
 */
import { useRouter } from 'expo-router';
import { Fragment, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { FormMessage } from '@/components/auth';
import { Divider, FilterTabs, InlineEmpty, QueryState } from '@/components/common';
import { currentWeekStart, WeekPicker, WeeklySummaryRow } from '@/components/reports';
import { StudentRow } from '@/components/teacher';
import { Button, Card, Screen } from '@/components/ui';
import { spacing, typography } from '@/constants/theme';
import { useAuth } from '@/context/AuthContext';
import { useWeeklyReports } from '@/hooks/useReports';
import { useStudents } from '@/hooks/useStudents';
import { exportPdf } from '@/lib/pdf';
import { toTurkishMessage } from '@/services/errors';
import { weekBounds } from '@/services/reports';
import { buildClassReportHtml } from '@/utils/reportHtml';

type Section = 'weekly' | 'exams';

export default function TeacherReportsScreen() {
  const router = useRouter();
  const { user } = useAuth();
  const [section, setSection] = useState<Section>('weekly');
  const [week, setWeek] = useState(currentWeekStart);
  const reports = useWeeklyReports(week);
  const students = useStudents();
  const [pdfBusy, setPdfBusy] = useState(false);
  const [pdfError, setPdfError] = useState<string | null>(null);

  const active = section === 'weekly' ? reports : students;

  const handleClassPdf = async () => {
    if (!reports.data) return;
    setPdfError(null);
    setPdfBusy(true);
    try {
      const { weekEnd } = weekBounds(week);
      await exportPdf(buildClassReportHtml(reports.data, week, weekEnd, user?.fullName ?? ''), 'Haftalık sınıf özeti');
    } catch (e) {
      setPdfError(toTurkishMessage(e));
    } finally {
      setPdfBusy(false);
    }
  };

  const openStudentReport = (studentId: string) => router.push({ pathname: '/teacher/report/[studentId]', params: { studentId, week } });

  return (
    <Screen onRefresh={active.refetch} refreshing={active.isRefetching}>
      <View style={styles.header}>
        <View style={styles.headerText}>
          <Text style={typography.title}>Raporlar</Text>
          <Text style={typography.caption}>Haftalık raporlar, PDF çıktıları ve deneme gelişimi</Text>
        </View>
        {section === 'exams' && !!students.data?.length && (
          <Button title="+ Deneme" onPress={() => router.push('/teacher/exam-form')} style={styles.addButton} />
        )}
      </View>

      <FilterTabs<Section>
        value={section}
        onChange={setSection}
        tabs={[
          { key: 'weekly', label: 'Haftalık Rapor' },
          { key: 'exams', label: 'Deneme Takibi' },
        ]}
      />

      {section === 'weekly' && (
        <>
          <WeekPicker value={week} onChange={setWeek} />
          <QueryState isLoading={reports.isLoading} error={!reports.data ? reports.error : null} onRetry={reports.refetch} />
          {reports.data && reports.data.length === 0 && (
            <Card>
              <InlineEmpty icon="person-add-outline" text="Rapor oluşturabilmek için önce Öğrenciler sekmesinden öğrenci ekle." />
            </Card>
          )}
          {reports.data && reports.data.length > 0 && (
            <>
              <Card>
                {reports.data.map((r, i) => (
                  <Fragment key={r.student.id}>
                    {i > 0 && <Divider />}
                    <WeeklySummaryRow report={r} onPress={() => openStudentReport(r.student.id)} />
                  </Fragment>
                ))}
              </Card>
              {pdfError && <FormMessage type="error" text={pdfError} />}
              <Button title="Sınıf Özetini PDF Olarak Al" variant="secondary" onPress={handleClassPdf} loading={pdfBusy} />
              <Text style={[typography.caption, styles.center]}>
                Öğrenciye dokunarak ayrıntılı haftalık raporunu aç; değerlendirme notunu ekleyip PDF olarak veliye gönderebilirsin.
              </Text>
            </>
          )}
        </>
      )}

      {section === 'exams' && (
        <>
          <QueryState isLoading={students.isLoading} error={!students.data ? students.error : null} onRetry={students.refetch} />
          {students.data && (
            <Card>
              {students.data.length === 0 && (
                <InlineEmpty icon="person-add-outline" text="Deneme sonucu girebilmek için önce Öğrenciler sekmesinden öğrenci ekle." />
              )}
              {students.data.map((s, i) => (
                <Fragment key={s.id}>
                  {i > 0 && <Divider />}
                  <StudentRow student={s} onPress={() => router.push({ pathname: '/teacher/exams/[studentId]', params: { studentId: s.id } })} />
                </Fragment>
              ))}
            </Card>
          )}
        </>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  headerText: { flex: 1, gap: 2 },
  addButton: { height: 42, paddingHorizontal: spacing.lg },
  center: { textAlign: 'center' },
});

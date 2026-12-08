/**
 * ÖĞRENCİNİN HAFTALIK RAPORU (/teacher/report/[studentId]?week=YYYY-MM-DD)
 * Hafta seçimi, özet (ödev, soru, video, deneme, ders), öğretmen değerlendirmesi ve ayrıntılar.
 * "PDF Oluştur" telefonda PDF dosyasını paylaşım menüsüyle (WhatsApp, e-posta...) açar; web'de yazdırma penceresini açar.
 * Değerlendirme notu sadece PDF'e yazılır, kaydedilmez.
 */
import { Ionicons } from '@expo/vector-icons';
import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { Fragment, useState } from 'react';
import { Platform, StyleSheet, Text, View } from 'react-native';

import { FormMessage } from '@/components/auth';
import { Divider, HomeworkItem, InlineEmpty, LessonItem, QueryState } from '@/components/common';
import { currentWeekStart, WeekPicker } from '@/components/reports';
import { NetTrendCard } from '@/components/student';
import { Button, Card, Screen, SectionHeader, StatCard, TextField } from '@/components/ui';
import { colors, spacing, typography } from '@/constants/theme';
import { useAuth } from '@/context/AuthContext';
import { useWeeklyReports } from '@/hooks/useReports';
import { exportPdf } from '@/lib/pdf';
import { toTurkishMessage } from '@/services/errors';
import { toDateString } from '@/utils/date';
import { formatNet, formatShortDate } from '@/utils/format';
import { buildStudentReportHtml } from '@/utils/reportHtml';

const isWeekParam = (v: unknown): v is string => typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v);

export default function StudentWeeklyReportScreen() {
  const params = useLocalSearchParams<{ studentId: string; week?: string }>();
  const router = useRouter();
  const { user } = useAuth();
  const [week, setWeek] = useState(() => (isWeekParam(params.week) ? params.week : currentWeekStart()));
  const { data, isLoading, error, refetch, isRefetching } = useWeeklyReports(week, params.studentId);
  const [note, setNote] = useState('');
  const [pdfBusy, setPdfBusy] = useState(false);
  const [pdfError, setPdfError] = useState<string | null>(null);

  const report = data?.[0];

  const handlePdf = async () => {
    if (!report) return;
    setPdfError(null);
    setPdfBusy(true);
    try {
      await exportPdf(buildStudentReportHtml(report, user?.fullName ?? '', note), `${report.student.fullName} haftalık rapor`);
    } catch (e) {
      setPdfError(toTurkishMessage(e));
    } finally {
      setPdfBusy(false);
    }
  };

  if (data && !report) {
    return (
      <Screen edges={[]}>
        <FormMessage type="error" text="Bu öğrenci listende bulunamadı. Listeden çıkarılmış olabilir." />
        <Button title="Raporlara dön" variant="secondary" onPress={() => router.navigate('/teacher/reports')} />
      </Screen>
    );
  }

  const hs = report?.homeworkStats;
  const vs = report?.videoStats;
  const today = toDateString(new Date());

  return (
    <Screen edges={[]} onRefresh={refetch} refreshing={isRefetching}>
      <Stack.Screen options={{ title: report ? report.student.fullName : 'Haftalık Rapor' }} />
      <WeekPicker value={week} onChange={setWeek} />
      <QueryState isLoading={isLoading} error={!data ? error : null} onRetry={refetch} />

      {report && hs && vs && (
        <>
          <View style={styles.grid}>
            <StatCard icon="clipboard" label="Tamamlanan ödev" value={`${hs.completed}/${hs.total}`} />
            <StatCard
              icon="checkmark-done"
              label="Çözülen soru"
              value={`${hs.solvedQuestions}/${hs.totalQuestions}`}
              tint={colors.info}
              tintSoft={colors.infoSoft}
            />
            <StatCard icon="logo-youtube" label="İzlenen video" value={`${vs.watched}/${vs.total}`} tint={colors.danger} tintSoft={colors.dangerSoft} />
            <StatCard icon="trending-up" label="Deneme" value={String(report.exams.length)} tint={colors.warning} tintSoft={colors.warningSoft} />
          </View>

          <Card style={styles.pdfCard}>
            <TextField
              label="Öğretmen değerlendirmesi (PDF'e eklenir)"
              placeholder="Örn: Bu hafta matematikte çok iyi ilerledi, Türkçe paragraf sorularına ağırlık vermeli."
              value={note}
              onChangeText={setNote}
              multiline
              maxLength={1500}
              style={styles.noteInput}
            />
            {pdfError && <FormMessage type="error" text={pdfError} />}
            <Button title={Platform.OS === 'web' ? 'PDF Oluştur / Yazdır' : 'PDF Oluştur ve Paylaş'} onPress={handlePdf} loading={pdfBusy} />
            <View style={styles.hint}>
              <Ionicons name="information-circle-outline" size={14} color={colors.textMuted} />
              <Text style={[typography.caption, styles.flex]}>
                {Platform.OS === 'web'
                  ? 'Yazdırma penceresinde Hedef olarak "PDF olarak kaydet"i seç.'
                  : 'PDF hazırlanınca paylaşım menüsü açılır: WhatsApp, e-posta veya Dosyalar\'a kaydedebilirsin.'}
              </Text>
            </View>
          </Card>

          <SectionHeader title={`Ödevler (${hs.total})`} />
          <Card>
            {report.homework.length === 0 && <InlineEmpty icon="clipboard-outline" text="Bu hafta verilen, teslim edilen veya teslim tarihi olan ödev yok." />}
            {report.homework.map((hw, i) => (
              <Fragment key={hw.id}>
                {i > 0 && <Divider />}
                <HomeworkItem homework={hw} showDueDate onPress={() => router.push({ pathname: '/teacher/homework-form', params: { id: hw.id } })} />
              </Fragment>
            ))}
          </Card>

          <SectionHeader title={`Video Ödevleri (${vs.total})`} />
          <Card>
            {report.videos.length === 0 && <InlineEmpty icon="logo-youtube" text="Bu hafta video ödevi yok." />}
            {report.videos.map((v, i) => {
              const late = !v.watchedAt && !!v.dueDate && v.dueDate < today;
              return (
                <Fragment key={v.id}>
                  {i > 0 && <Divider />}
                  <View style={styles.videoRow}>
                    <Ionicons
                      name={v.watchedAt ? 'checkmark-circle' : late ? 'alert-circle' : 'ellipse-outline'}
                      size={20}
                      color={v.watchedAt ? colors.success : late ? colors.danger : colors.textLight}
                    />
                    <View style={styles.flex}>
                      <Text style={styles.rowTitle} numberOfLines={2}>
                        {v.title}
                      </Text>
                      <Text style={typography.caption}>
                        {v.watchedAt
                          ? `İzledi · ${formatShortDate(toDateString(new Date(v.watchedAt)))}`
                          : late
                            ? `İzlemedi · son tarih ${formatShortDate(v.dueDate!)}`
                            : 'Henüz izlemedi'}
                      </Text>
                    </View>
                  </View>
                </Fragment>
              );
            })}
          </Card>

          <SectionHeader
            title={`Denemeler (${report.exams.length})`}
            actionLabel="Ders ders gör"
            onActionPress={() => router.push({ pathname: '/teacher/exams/[studentId]', params: { studentId: report.student.id } })}
          />
          <Card>
            {report.exams.length === 0 && <InlineEmpty icon="stats-chart-outline" text="Bu hafta deneme sınavı yok." />}
            {report.exams.map((e, i) => {
              const diff = e.previousNet == null ? null : e.totalNet - e.previousNet;
              return (
                <Fragment key={e.id}>
                  {i > 0 && <Divider />}
                  <View style={styles.examRow}>
                    <View style={styles.flex}>
                      <Text style={styles.rowTitle}>{e.name}</Text>
                      <Text style={typography.caption}>
                        {e.type} · {formatShortDate(e.date)}
                      </Text>
                    </View>
                    <View style={styles.examNet}>
                      <Text style={styles.net}>{formatNet(e.totalNet)} net</Text>
                      {diff != null && (
                        <Text style={[styles.diff, { color: diff >= 0 ? colors.success : colors.danger }]}>
                          {diff >= 0 ? '+' : '−'}
                          {formatNet(Math.abs(diff))} öncekine göre
                        </Text>
                      )}
                    </View>
                  </View>
                </Fragment>
              );
            })}
          </Card>
          {report.trend.length > 1 && <NetTrendCard exams={report.trend} />}

          {report.lessons.length > 0 && (
            <>
              <SectionHeader title={`Dersler (${report.lessons.length})`} />
              <Card>
                {report.lessons.map((lesson, i) => (
                  <Fragment key={lesson.id}>
                    {i > 0 && <Divider />}
                    <LessonItem lesson={lesson} showDate />
                  </Fragment>
                ))}
              </Card>
            </>
          )}
        </>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.md },
  pdfCard: { gap: spacing.md },
  noteInput: { height: 96, paddingTop: spacing.md, textAlignVertical: 'top' },
  hint: { flexDirection: 'row', gap: spacing.xs + 2, alignItems: 'flex-start' },
  flex: { flex: 1, gap: 2 },
  videoRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, paddingVertical: spacing.md },
  examRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, paddingVertical: spacing.md },
  rowTitle: { fontSize: 15, fontWeight: '600', color: colors.text },
  examNet: { alignItems: 'flex-end', gap: 2 },
  net: { fontSize: 16, fontWeight: '700', color: colors.text },
  diff: { fontSize: 12, fontWeight: '600' },
});

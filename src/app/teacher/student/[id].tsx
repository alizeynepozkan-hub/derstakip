/**
 * ÖĞRENCİ DETAYI (/teacher/student/[id])
 * Öğrencinin bilgileri, ödev özeti, deneme net gelişimi, yaklaşan dersleri ve son ödevleri.
 * Buradan öğrencinin sınıf/hedef bilgisi düzenlenir veya öğrenci listeden çıkarılır (ödevleriyle birlikte).
 */
import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { Fragment, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { FormMessage } from '@/components/auth';
import { Divider, HomeworkItem, InlineEmpty, LessonItem, QueryState } from '@/components/common';
import { NetTrendCard } from '@/components/student';
import { studentMeta } from '@/components/teacher';
import { Avatar, Button, Card, Screen, SectionHeader, StatCard } from '@/components/ui';
import { TeacherVideoAssignments } from '@/components/videos';
import { colors, spacing, typography } from '@/constants/theme';
import { useRemoveStudent, useStudentDetail } from '@/hooks/useStudents';
import { toTurkishMessage } from '@/services/errors';
import { confirmAction } from '@/utils/confirm';
import { formatShortDate } from '@/utils/format';
import { toDateString } from '@/utils/date';

export default function StudentDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const { data, isLoading, error, refetch, isRefetching } = useStudentDetail(id);
  const removeStudent = useRemoveStudent();
  const [removeError, setRemoveError] = useState<string | null>(null);

  if (data === null) {
    return (
      <Screen edges={[]}>
        <FormMessage type="error" text="Bu öğrenci listende bulunamadı. Listeden çıkarılmış olabilir." />
        <Button title="Öğrencilere dön" variant="secondary" onPress={() => router.navigate('/teacher/students')} />
      </Screen>
    );
  }

  const handleRemove = async () => {
    if (!data) return;
    const ok = await confirmAction(
      'Öğrenciyi çıkar',
      `${data.student.fullName} öğrenci listenden çıkarılacak ve ona verdiğin ${
        data.homeworkStats.total ? `${data.homeworkStats.total} ödevin tamamı` : 'tüm ödevler'
      } ve video ödevleri kalıcı olarak silinecek. Öğrencinin hesabı silinmez; ileride e-postasıyla tekrar ekleyebilirsin.`,
      'Çıkar',
    );
    if (!ok) return;
    setRemoveError(null);
    try {
      await removeStudent.mutateAsync(data.student.id);
      router.navigate('/teacher/students');
    } catch (e) {
      setRemoveError(toTurkishMessage(e));
    }
  };

  const stats = data?.homeworkStats;

  return (
    <Screen edges={[]} onRefresh={refetch} refreshing={isRefetching}>
      {data && <Stack.Screen options={{ title: data.student.fullName }} />}
      <QueryState isLoading={isLoading} error={!data ? error : null} onRetry={refetch} />

      {data && stats && (
        <>
          <Card style={styles.profile}>
            <Avatar name={data.student.fullName} size={64} />
            <View style={styles.profileText}>
              <Text style={typography.heading}>{data.student.fullName}</Text>
              <Text style={typography.caption}>{data.student.email}</Text>
              <Text style={styles.meta}>{studentMeta(data.student)}</Text>
              <Text style={styles.added}>{formatShortDate(toDateString(new Date(data.addedAt)))} tarihinde eklendi</Text>
            </View>
          </Card>

          <View style={styles.grid}>
            <StatCard icon="clipboard" label="Tamamlanan ödev" value={`${stats.completed}/${stats.total}`} />
            <StatCard
              icon="alert-circle"
              label="Geciken ödev"
              value={String(stats.late)}
              tint={stats.late ? colors.danger : colors.success}
              tintSoft={stats.late ? colors.dangerSoft : colors.successSoft}
            />
            <StatCard
              icon="checkmark-done"
              label="Çözülen soru"
              value={`${stats.solvedQuestions}/${stats.totalQuestions}`}
              tint={colors.info}
              tintSoft={colors.infoSoft}
            />
            <StatCard icon="trending-up" label="Deneme sayısı" value={String(data.examCount)} tint={colors.warning} tintSoft={colors.warningSoft} />
          </View>

          <SectionHeader
            title="Deneme Gelişimi"
            actionLabel={data.examCount ? 'Ders ders gör' : '+ Deneme Gir'}
            onActionPress={() =>
              data.examCount
                ? router.push({ pathname: '/teacher/exams/[studentId]', params: { studentId: data.student.id } })
                : router.push({ pathname: '/teacher/exam-form', params: { studentId: data.student.id } })
            }
          />
          {data.exams.length > 0 ? (
            <NetTrendCard exams={data.exams} />
          ) : (
            <Card>
              <InlineEmpty icon="stats-chart-outline" text="Henüz deneme sonucu girilmemiş." />
            </Card>
          )}

          <SectionHeader title="Yaklaşan Dersler" />
          <Card>
            {data.upcomingLessons.length === 0 && <InlineEmpty icon="calendar-clear-outline" text="Planlanmış ders yok." />}
            {data.upcomingLessons.map((lesson, i) => (
              <Fragment key={lesson.id}>
                {i > 0 && <Divider />}
                <LessonItem lesson={lesson} showDate />
              </Fragment>
            ))}
          </Card>

          <SectionHeader
            title="Ödevler"
            actionLabel="+ Ödev Ver"
            onActionPress={() => router.push({ pathname: '/teacher/homework-form', params: { studentId: data.student.id } })}
          />
          <Card>
            {data.homework.length === 0 && <InlineEmpty icon="clipboard-outline" text="Bu öğrenciye henüz ödev verilmemiş." />}
            {data.homework.map((hw, i) => (
              <Fragment key={hw.id}>
                {i > 0 && <Divider />}
                <HomeworkItem homework={hw} showDueDate onPress={() => router.push({ pathname: '/teacher/homework-form', params: { id: hw.id } })} />
              </Fragment>
            ))}
          </Card>

          <SectionHeader title="Video Ödevleri" actionLabel="Video Kütüphanem" onActionPress={() => router.push('/teacher/videos')} />
          <TeacherVideoAssignments studentId={data.student.id} />

          {removeError && <FormMessage type="error" text={removeError} />}
          <View style={styles.actions}>
            <Button
              title="Günlük Program Yap"
              onPress={() => router.push({ pathname: '/teacher/schedule', params: { studentId: data.student.id } })}
            />
            <Button
              title="Haftalık Rapor / PDF"
              onPress={() => router.push({ pathname: '/teacher/report/[studentId]', params: { studentId: data.student.id } })}
            />
            <Button
              title="Sınıf ve Hedefi Düzenle"
              variant="secondary"
              onPress={() => router.push({ pathname: '/teacher/student-form', params: { id: data.student.id } })}
            />
            <Button title="Öğrenciyi Listeden Çıkar" variant="ghost" onPress={handleRemove} loading={removeStudent.isPending} />
          </View>
        </>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  profile: { flexDirection: 'row', alignItems: 'center', gap: spacing.lg },
  profileText: { flex: 1, gap: 2 },
  meta: { fontSize: 14, fontWeight: '600', color: colors.primary, marginTop: spacing.xs },
  added: { fontSize: 12, color: colors.textLight },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.md },
  actions: { gap: spacing.sm },
});

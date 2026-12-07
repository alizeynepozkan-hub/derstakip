/**
 * ÖĞRETMEN ANA SAYFASI (/teacher)
 * Özet istatistikler, hızlı işlemler, bugünkü dersler, bekleyen ödevler ve öğrenci listesi.
 * Veriler Supabase'ten gelir (src/services/dashboard.ts); aşağı çekerek yenilenebilir.
 */
import { useRouter } from 'expo-router';
import { Fragment } from 'react';
import { StyleSheet, View } from 'react-native';

import { DashboardHeader, Divider, HomeworkItem, InlineEmpty, LessonItem, QueryState } from '@/components/common';
import { QuickActions, StudentRow } from '@/components/teacher';
import { Card, Screen, SectionHeader, StatCard } from '@/components/ui';
import { colors, spacing } from '@/constants/theme';
import { useAuth } from '@/context/AuthContext';
import { useTeacherDashboard } from '@/hooks/useDashboard';
import { formatNet } from '@/utils/format';

export default function TeacherHomeScreen() {
  const { user } = useAuth();
  const router = useRouter();
  const { data, isLoading, error, refetch, isRefetching } = useTeacherDashboard();

  const lessonCount = data?.todayLessons.length ?? 0;
  const subtitle = !data ? 'Programın yükleniyor…' : lessonCount ? `Bugün ${lessonCount} dersin var.` : 'Bugün dersin yok.';

  return (
    <Screen onRefresh={refetch} refreshing={isRefetching}>
      <DashboardHeader name={user?.fullName ?? ''} subtitle={subtitle} onAvatarPress={() => router.push('/teacher/profile')} />

      <QueryState isLoading={isLoading} error={!data ? error : null} onRetry={refetch} />

      {data && (
        <>
          <View style={styles.grid}>
            <StatCard icon="people" label="Öğrenci" value={String(data.stats.studentCount)} />
            <StatCard icon="calendar" label="Bu haftaki ders" value={String(data.stats.weeklyLessonCount)} tint={colors.info} tintSoft={colors.infoSoft} />
            <StatCard icon="clipboard" label="Bekleyen ödev" value={String(data.stats.pendingHomeworkCount)} tint={colors.warning} tintSoft={colors.warningSoft} />
            <StatCard
              icon="trending-up"
              label={data.stats.averageNetType ? `Ort. ${data.stats.averageNetType} neti` : 'Ortalama net'}
              value={formatNet(data.stats.averageNet == null ? null : Math.round(data.stats.averageNet * 100) / 100)} tint={colors.success} tintSoft={colors.successSoft} />
          </View>

          <Card>
            <QuickActions />
          </Card>

          <SectionHeader title="Bugünkü Dersler" actionLabel="Program" onActionPress={() => router.navigate('/teacher/schedule')} />
          <Card>
            {data.todayLessons.length === 0 && <InlineEmpty icon="calendar-clear-outline" text="Bugün planlanmış dersin yok." />}
            {data.todayLessons.map((lesson, i) => (
              <Fragment key={lesson.id}>
                {i > 0 && <Divider />}
                <LessonItem lesson={lesson} />
              </Fragment>
            ))}
          </Card>

          <SectionHeader title="Ödev Takibi" actionLabel="Tümü" onActionPress={() => router.navigate('/teacher/homework')} />
          <Card>
            {data.pendingHomework.length === 0 && <InlineEmpty icon="checkmark-done-outline" text="Bekleyen ödev yok." />}
            {data.pendingHomework.map((hw, i) => (
              <Fragment key={hw.id}>
                {i > 0 && <Divider />}
                <HomeworkItem homework={hw} onPress={() => router.push({ pathname: '/teacher/homework-form', params: { id: hw.id } })} />
              </Fragment>
            ))}
          </Card>

          <SectionHeader title="Öğrencilerim" actionLabel="Tümü" onActionPress={() => router.navigate('/teacher/students')} />
          <Card>
            {data.students.length === 0 && (
              <InlineEmpty icon="person-add-outline" text="Henüz öğrencin yok. Öğrencilerin uygulamaya kayıt olduktan sonra onları e-postalarıyla ekleyebilirsin." />
            )}
            {data.students.slice(0, 3).map((s, i) => (
              <Fragment key={s.id}>
                {i > 0 && <Divider />}
                <StudentRow student={s} onPress={() => router.push({ pathname: '/teacher/student/[id]', params: { id: s.id } })} />
              </Fragment>
            ))}
          </Card>
        </>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.md },
});

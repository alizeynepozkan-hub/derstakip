/**
 * ÖĞRENCİ ANA SAYFASI (/student)
 * Bu haftanın ödev ilerlemesi, bugünkü dersler, ödevler ve deneme net gelişimi.
 * Veriler Supabase'ten gelir (src/services/dashboard.ts); aşağı çekerek yenilenebilir.
 */
import { useRouter } from 'expo-router';
import { Fragment } from 'react';

import { DashboardHeader, Divider, HomeworkItem, InlineEmpty, LessonItem, QueryState } from '@/components/common';
import { NetTrendCard, WeeklyGoalCard } from '@/components/student';
import { Card, Screen, SectionHeader } from '@/components/ui';
import { StudentVideoList } from '@/components/videos';
import { useAuth } from '@/context/AuthContext';
import { useStudentDashboard } from '@/hooks/useDashboard';
import { useVideoAssignments } from '@/hooks/useVideos';

export default function StudentHomeScreen() {
  const { user } = useAuth();
  const router = useRouter();
  const { data, isLoading, error, refetch, isRefetching } = useStudentDashboard();
  const videos = useVideoAssignments();
  const videosToWatch = videos.data?.filter((v) => !v.watchedAt).length ?? 0;

  const openCount = data?.homework.filter((h) => h.status !== 'completed').length ?? 0;
  const subtitle = !data ? 'Bilgilerin yükleniyor…' : openCount ? `${openCount} ödevin seni bekliyor.` : 'Bekleyen ödevin yok.';

  return (
    <Screen
      onRefresh={() => {
        refetch();
        videos.refetch();
      }}
      refreshing={isRefetching}
    >
      <DashboardHeader name={user?.fullName ?? ''} subtitle={subtitle} onAvatarPress={() => router.push('/student/profile')} />

      <QueryState isLoading={isLoading} error={!data ? error : null} onRetry={refetch} />

      {data && (
        <>
          <WeeklyGoalCard
            solved={data.weekly.solvedQuestions}
            total={data.weekly.totalQuestions}
            completedHomework={data.weekly.completedHomework}
            totalHomework={data.weekly.totalHomework}
          />

          <SectionHeader title="Bugünkü Dersler" actionLabel="Program" onActionPress={() => router.navigate('/student/schedule')} />
          <Card>
            {data.todayLessons.length === 0 && <InlineEmpty icon="calendar-clear-outline" text="Bugün dersin yok." />}
            {data.todayLessons.map((lesson, i) => (
              <Fragment key={lesson.id}>
                {i > 0 && <Divider />}
                <LessonItem lesson={lesson} />
              </Fragment>
            ))}
          </Card>

          <SectionHeader title="Ödevlerim" actionLabel="Tümü" onActionPress={() => router.navigate('/student/homework')} />
          <Card>
            {data.homework.length === 0 && <InlineEmpty icon="clipboard-outline" text="Henüz sana verilmiş bir ödev yok." />}
            {data.homework.map((hw, i) => (
              <Fragment key={hw.id}>
                {i > 0 && <Divider />}
                <HomeworkItem homework={hw} onPress={() => router.push({ pathname: '/student/homework/[id]', params: { id: hw.id } })} />
              </Fragment>
            ))}
          </Card>

          {/* Sadece izlenmemiş video varsa görünür */}
          {videosToWatch > 0 && (
            <>
              <SectionHeader title={`İzlenecek Videolar (${videosToWatch})`} actionLabel="Tümü" onActionPress={() => router.navigate('/student/homework')} />
              <StudentVideoList limit={2} />
            </>
          )}

          <SectionHeader title="Deneme Gelişimi" actionLabel="Detay" onActionPress={() => router.navigate('/student/exams')} />
          {data.exams.length === 0 ? (
            <Card>
              <InlineEmpty icon="stats-chart-outline" text="Henüz deneme sonucun yok. İlk denemeni girdiğinde gelişimin burada görünecek." />
            </Card>
          ) : (
            <NetTrendCard exams={data.exams} />
          )}
        </>
      )}
    </Screen>
  );
}

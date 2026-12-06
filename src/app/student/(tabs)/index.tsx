/**
 * ÖĞRENCİ ANA SAYFASI (/student)
 * Haftalık hedef kartı, bugünkü dersler, yaklaşan ödevler ve deneme net gelişimi.
 * Veriler şimdilik src/data/mock.ts dosyasından gelir.
 */
import { useRouter } from 'expo-router';
import { Fragment } from 'react';

import { DashboardHeader, Divider, HomeworkItem, LessonItem } from '@/components/common';
import { NetTrendCard, WeeklyGoalCard } from '@/components/student';
import { Card, Screen, SectionHeader } from '@/components/ui';
import { useAuth } from '@/context/AuthContext';
import { studentExams, studentHomework, studentTodayLessons, studentWeeklySummary } from '@/data/mock';

export default function StudentHomeScreen() {
  const { user } = useAuth();
  const router = useRouter();
  const openHomework = studentHomework.filter((h) => h.status !== 'completed');

  return (
    <Screen>
      <DashboardHeader
        name={user?.fullName ?? ''}
        subtitle={`${openHomework.length} ödevin seni bekliyor.`}
        onAvatarPress={() => router.push('/student/profile')}
      />

      <WeeklyGoalCard
        solved={studentWeeklySummary.solvedQuestions}
        goal={studentWeeklySummary.weeklyGoal}
        completedHomework={studentWeeklySummary.completedHomework}
        totalHomework={studentWeeklySummary.totalHomework}
      />

      <SectionHeader title="Bugünkü Dersler" actionLabel="Program" onActionPress={() => router.navigate('/student/schedule')} />
      <Card>
        {studentTodayLessons.map((lesson, i) => (
          <Fragment key={lesson.id}>
            {i > 0 && <Divider />}
            <LessonItem lesson={lesson} />
          </Fragment>
        ))}
      </Card>

      <SectionHeader title="Ödevlerim" actionLabel="Tümü" onActionPress={() => router.navigate('/student/homework')} />
      <Card>
        {studentHomework.map((hw, i) => (
          <Fragment key={hw.id}>
            {i > 0 && <Divider />}
            <HomeworkItem homework={hw} />
          </Fragment>
        ))}
      </Card>

      <SectionHeader title="Deneme Gelişimi" actionLabel="Detay" onActionPress={() => router.navigate('/student/exams')} />
      <NetTrendCard exams={studentExams} />
    </Screen>
  );
}

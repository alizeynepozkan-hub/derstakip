/**
 * ÖĞRETMEN ANA SAYFASI (/teacher)
 * Özet istatistikler, hızlı işlemler, bugünkü dersler, takip edilmesi gereken ödevler
 * ve öğrenci listesi önizlemesi. Veriler şimdilik src/data/mock.ts dosyasından gelir.
 */
import { useRouter } from 'expo-router';
import { Fragment } from 'react';
import { StyleSheet, View } from 'react-native';

import { DashboardHeader, Divider, HomeworkItem, LessonItem } from '@/components/common';
import { QuickActions, StudentRow } from '@/components/teacher';
import { Card, Screen, SectionHeader, StatCard } from '@/components/ui';
import { colors, spacing } from '@/constants/theme';
import { useAuth } from '@/context/AuthContext';
import { teacherPendingHomework, teacherStats, teacherStudents, teacherTodayLessons } from '@/data/mock';
import { formatNet } from '@/utils/format';

export default function TeacherHomeScreen() {
  const { user } = useAuth();
  const router = useRouter();

  return (
    <Screen>
      <DashboardHeader
        name={user?.fullName ?? ''}
        subtitle={`Bugün ${teacherTodayLessons.length} dersin var.`}
        onAvatarPress={() => router.push('/teacher/profile')}
      />

      <View style={styles.grid}>
        <StatCard icon="people" label="Öğrenci" value={String(teacherStats.studentCount)} />
        <StatCard icon="calendar" label="Bu haftaki ders" value={String(teacherStats.weeklyLessonCount)} tint={colors.info} tintSoft={colors.infoSoft} />
        <StatCard icon="clipboard" label="Bekleyen ödev" value={String(teacherStats.pendingHomeworkCount)} tint={colors.warning} tintSoft={colors.warningSoft} />
        <StatCard icon="trending-up" label="Ortalama net" value={formatNet(teacherStats.averageNet)} tint={colors.success} tintSoft={colors.successSoft} />
      </View>

      <Card>
        <QuickActions />
      </Card>

      <SectionHeader title="Bugünkü Dersler" actionLabel="Program" onActionPress={() => router.navigate('/teacher/schedule')} />
      <Card>
        {teacherTodayLessons.map((lesson, i) => (
          <Fragment key={lesson.id}>
            {i > 0 && <Divider />}
            <LessonItem lesson={lesson} />
          </Fragment>
        ))}
      </Card>

      <SectionHeader title="Ödev Takibi" actionLabel="Tümü" onActionPress={() => router.navigate('/teacher/homework')} />
      <Card>
        {teacherPendingHomework.map((hw, i) => (
          <Fragment key={hw.id}>
            {i > 0 && <Divider />}
            <HomeworkItem homework={hw} />
          </Fragment>
        ))}
      </Card>

      <SectionHeader title="Öğrencilerim" actionLabel="Tümü" onActionPress={() => router.navigate('/teacher/students')} />
      <Card>
        {teacherStudents.slice(0, 3).map((s, i) => (
          <Fragment key={s.id}>
            {i > 0 && <Divider />}
            <StudentRow student={s} />
          </Fragment>
        ))}
      </Card>
    </Screen>
  );
}

const styles = StyleSheet.create({
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.md },
});

/**
 * ÖĞRENCİNİN DENEMELERİ (/teacher/exams/[studentId])
 * Öğretmen, öğrencisinin deneme gelişimini (toplam, test ve ders bazında) görür, yeni deneme girer,
 * listedeki denemeye dokunarak düzenler veya siler.
 */
import { Stack, useLocalSearchParams, useRouter } from 'expo-router';

import { QueryState } from '@/components/common';
import { ExamProgressView } from '@/components/exams';
import { Button, Card, EmptyState, Screen } from '@/components/ui';
import { useExams } from '@/hooks/useExams';
import { useStudents } from '@/hooks/useStudents';

export default function TeacherStudentExamsScreen() {
  const { studentId } = useLocalSearchParams<{ studentId: string }>();
  const router = useRouter();
  const { data, isLoading, error, refetch, isRefetching } = useExams(studentId);
  const student = useStudents().data?.find((s) => s.id === studentId);

  const addExam = () => router.push({ pathname: '/teacher/exam-form', params: { studentId } });

  return (
    <Screen edges={[]} onRefresh={refetch} refreshing={isRefetching}>
      <Stack.Screen options={{ title: student ? `${student.fullName} · Denemeler` : 'Denemeler' }} />
      <QueryState isLoading={isLoading} error={!data ? error : null} onRetry={refetch} />

      {data && data.length === 0 && (
        <Card>
          <EmptyState
            icon="stats-chart-outline"
            title="Henüz deneme yok"
            description="LGS, TYT veya AYT denemesinin ders ders doğru ve yanlış sayılarını gir; netler otomatik hesaplanır ve gelişim grafiği oluşur."
          />
          <Button title="Deneme Gir" onPress={addExam} />
        </Card>
      )}

      {data && data.length > 0 && (
        <ExamProgressView
          exams={data}
          rowIcon="create-outline"
          listAction={{ label: '+ Deneme Gir', onPress: addExam }}
          onExamPress={(exam) => router.push({ pathname: '/teacher/exam-form', params: { id: exam.id } })}
        />
      )}
    </Screen>
  );
}

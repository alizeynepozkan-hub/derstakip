/**
 * DENEMELERİM (/student/exams)
 * Öğrenci, öğretmeninin girdiği deneme sonuçlarını ve gelişimini görür: toplam, test ve ders bazında
 * (örn. sadece Türkçe) net grafiği, ders ders özet ve deneme listesi. Sonuçları sadece öğretmen girer.
 */
import { useRouter } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';

import { QueryState } from '@/components/common';
import { ExamProgressView } from '@/components/exams';
import { Card, EmptyState, Screen } from '@/components/ui';
import { typography } from '@/constants/theme';
import { useExams } from '@/hooks/useExams';

export default function StudentExamsScreen() {
  const router = useRouter();
  const { data, isLoading, error, refetch, isRefetching } = useExams();

  return (
    <Screen onRefresh={refetch} refreshing={isRefetching}>
      <View style={styles.header}>
        <Text style={typography.title}>Denemelerim</Text>
        {!!data?.length && <Text style={typography.caption}>Bir ders seçerek o dersteki gelişimini gör</Text>}
      </View>

      <QueryState isLoading={isLoading} error={!data ? error : null} onRetry={refetch} />

      {data && data.length === 0 && (
        <Card>
          <EmptyState
            icon="stats-chart-outline"
            title="Henüz deneme sonucun yok"
            description="Öğretmenin deneme sonuçlarını girdiğinde ders ders net gelişimini burada göreceksin."
          />
        </Card>
      )}

      {data && data.length > 0 && (
        <ExamProgressView exams={data} onExamPress={(exam) => router.push({ pathname: '/student/exams/[id]', params: { id: exam.id } })} />
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  header: { gap: 2 },
});

/**
 * RAPORLAR (/teacher/reports)
 * Deneme takibi: öğrencilerin son deneme netleri; öğrenciye dokununca ders ders gelişim grafiği açılır.
 * Yeni deneme sonucu buradan da girilir. (Haftalık rapor ve PDF çıktıları sonraki aşamada.)
 */
import { useRouter } from 'expo-router';
import { Fragment } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { Divider, InlineEmpty, QueryState } from '@/components/common';
import { StudentRow } from '@/components/teacher';
import { Button, Card, Screen, SectionHeader } from '@/components/ui';
import { spacing, typography } from '@/constants/theme';
import { useStudents } from '@/hooks/useStudents';

export default function TeacherReportsScreen() {
  const router = useRouter();
  const { data, isLoading, error, refetch, isRefetching } = useStudents();

  return (
    <Screen onRefresh={refetch} refreshing={isRefetching}>
      <View style={styles.header}>
        <View style={styles.headerText}>
          <Text style={typography.title}>Raporlar</Text>
          <Text style={typography.caption}>Deneme sonuçları ve ders ders net gelişimi</Text>
        </View>
        {!!data?.length && <Button title="+ Deneme" onPress={() => router.push('/teacher/exam-form')} style={styles.addButton} />}
      </View>

      <QueryState isLoading={isLoading} error={!data ? error : null} onRetry={refetch} />

      {data && (
        <>
          <SectionHeader title="Deneme Takibi" />
          <Card>
            {data.length === 0 && (
              <InlineEmpty icon="person-add-outline" text="Deneme sonucu girebilmek için önce Öğrenciler sekmesinden öğrenci ekle." />
            )}
            {data.map((s, i) => (
              <Fragment key={s.id}>
                {i > 0 && <Divider />}
                <StudentRow student={s} onPress={() => router.push({ pathname: '/teacher/exams/[studentId]', params: { studentId: s.id } })} />
              </Fragment>
            ))}
          </Card>
          <Card>
            <InlineEmpty icon="document-text-outline" text="Haftalık raporlar ve PDF çıktıları bir sonraki aşamada eklenecek." />
          </Card>
        </>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  headerText: { flex: 1, gap: 2 },
  addButton: { height: 42, paddingHorizontal: spacing.lg },
});

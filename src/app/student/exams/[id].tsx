/**
 * DENEME AYRINTISI (/student/exams/[id]) — öğrenci için salt okunur.
 * Ders bazında doğru / yanlış / boş / net tablosu ve toplam net.
 */
import { Stack, useLocalSearchParams } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';

import { FormMessage } from '@/components/auth';
import { QueryState } from '@/components/common';
import { ExamBreakdown } from '@/components/exams';
import { Badge, Card, Screen } from '@/components/ui';
import { EXAMS } from '@/constants/exams';
import { colors, spacing, typography } from '@/constants/theme';
import { useExam } from '@/hooks/useExams';
import { parseLocalDate } from '@/utils/date';
import { formatLongDate, formatNet } from '@/utils/format';

export default function StudentExamDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { data, isLoading, error, refetch } = useExam(id);

  if (data === null) {
    return (
      <Screen edges={[]}>
        <FormMessage type="error" text="Bu deneme bulunamadı. Öğretmenin silmiş olabilir." />
      </Screen>
    );
  }

  return (
    <Screen edges={[]}>
      {data && <Stack.Screen options={{ title: data.name }} />}
      <QueryState isLoading={isLoading} error={!data ? error : null} onRetry={refetch} />
      {data && (
        <>
          <Card style={styles.summary}>
            <View style={styles.flex}>
              <Badge label={data.type} color={colors.primary} backgroundColor={colors.primarySoft} />
              <Text style={typography.heading}>{data.name}</Text>
              <Text style={typography.caption}>{formatLongDate(parseLocalDate(data.date))}</Text>
            </View>
            <View style={styles.netBox}>
              <Text style={styles.net}>{formatNet(data.totalNet)}</Text>
              <Text style={typography.caption}>toplam net</Text>
            </View>
          </Card>
          <Card>
            <ExamBreakdown exam={data} />
          </Card>
          <Text style={[typography.caption, styles.center]}>{EXAMS[data.type].description}</Text>
        </>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1, gap: 4 },
  summary: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  netBox: { alignItems: 'flex-end' },
  net: { fontSize: 30, fontWeight: '700', color: colors.primary },
  center: { textAlign: 'center' },
});

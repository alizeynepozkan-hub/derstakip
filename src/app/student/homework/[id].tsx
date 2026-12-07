/**
 * ÖDEV İLERLEMESİ (/student/homework/[id])
 * Öğrenci çözdüğü soru sayısını günceller ve ödevi tamamlandı olarak işaretler (veya geri alır).
 * Ödevin başlığı, dersi, tarihi ve soru sayısını sadece öğretmen değiştirebilir.
 */
import { Ionicons } from '@expo/vector-icons';
import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { FormMessage } from '@/components/auth';
import { NumberStepper, QueryState } from '@/components/common';
import { Badge, Button, Card, ProgressBar, Screen } from '@/components/ui';
import { colors, spacing, typography } from '@/constants/theme';
import { useHomework, useUpdateHomeworkProgress } from '@/hooks/useHomework';
import { toTurkishMessage } from '@/services/errors';
import type { Homework } from '@/types';
import { parseLocalDate } from '@/utils/date';
import { formatDueLabel, formatLongDate } from '@/utils/format';

export default function HomeworkProgressScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { data, isLoading, error, refetch } = useHomework(id);

  if (data === null) {
    return (
      <Screen edges={[]}>
        <FormMessage type="error" text="Bu ödev bulunamadı. Öğretmenin silmiş olabilir." />
      </Screen>
    );
  }
  if (!data) {
    return (
      <Screen edges={[]}>
        <QueryState isLoading={isLoading} error={error} onRetry={refetch} />
      </Screen>
    );
  }
  // key: ödev yeniden yüklendiğinde form sunucudaki değerlerle baştan başlar
  return <ProgressForm key={`${data.id}-${data.solvedCount}-${data.completedAt}`} homework={data} />;
}

function ProgressForm({ homework }: { homework: Homework }) {
  const router = useRouter();
  const updateProgress = useUpdateHomeworkProgress();
  const [solved, setSolved] = useState(homework.solvedCount);
  const [formError, setFormError] = useState<string | null>(null);

  const isCompleted = homework.status === 'completed';
  const isLate = homework.status === 'late';
  const changed = solved !== homework.solvedCount;

  const save = async (completedAt: string | null, closeAfter: boolean) => {
    setFormError(null);
    try {
      await updateProgress.mutateAsync({ id: homework.id, solvedCount: solved, completedAt });
      if (closeAfter) router.back();
    } catch (e) {
      setFormError(toTurkishMessage(e));
    }
  };

  return (
    <Screen edges={[]}>
      <Stack.Screen options={{ title: homework.subject }} />

      <Card style={styles.info}>
        <View style={styles.titleRow}>
          <Text style={[typography.heading, styles.flex]}>{homework.title}</Text>
          <Badge
            label={isCompleted ? 'Tamamlandı' : formatDueLabel(homework.dueDate)}
            color={isCompleted ? colors.success : isLate ? colors.danger : colors.info}
            backgroundColor={isCompleted ? colors.successSoft : isLate ? colors.dangerSoft : colors.infoSoft}
          />
        </View>
        <InfoRow icon="book-outline" text={homework.subject} />
        {homework.teacherName && <InfoRow icon="person-outline" text={homework.teacherName} />}
        <InfoRow icon="calendar-outline" text={`Teslim: ${formatLongDate(parseLocalDate(homework.dueDate))}`} />
      </Card>

      {formError && <FormMessage type="error" text={formError} />}

      {homework.questionCount > 0 ? (
        <Card style={styles.progress}>
          <Text style={typography.label}>Çözdüğün soru sayısı</Text>
          <NumberStepper value={solved} max={homework.questionCount} onChange={setSolved} suffix={`/ ${homework.questionCount} soru`} />
          <ProgressBar value={solved / homework.questionCount} color={isCompleted ? colors.success : colors.primary} />
          {changed && (
            <Button title="İlerlemeyi Kaydet" variant="secondary" onPress={() => save(homework.completedAt, false)} loading={updateProgress.isPending} />
          )}
        </Card>
      ) : (
        <Card>
          <Text style={typography.caption}>Bu ödevde soru sayısı yok. Bitirdiğinde tamamlandı olarak işaretle.</Text>
        </Card>
      )}

      {isCompleted ? (
        <Button title="Tamamlanmadı Olarak İşaretle" variant="ghost" onPress={() => save(null, false)} loading={updateProgress.isPending} />
      ) : (
        <View style={styles.actions}>
          {homework.questionCount > 0 && solved < homework.questionCount && (
            <Text style={[typography.caption, styles.center]}>
              {homework.questionCount - solved} soru kaldı. Yine de bitirdiysen tamamlandı olarak işaretleyebilirsin.
            </Text>
          )}
          <Button title="Ödevi Tamamladım" onPress={() => save(new Date().toISOString(), true)} loading={updateProgress.isPending} />
        </View>
      )}
    </Screen>
  );
}

function InfoRow({ icon, text }: { icon: keyof typeof Ionicons.glyphMap; text: string }) {
  return (
    <View style={styles.infoRow}>
      <Ionicons name={icon} size={16} color={colors.textMuted} />
      <Text style={typography.caption}>{text}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  info: { gap: spacing.sm },
  titleRow: { flexDirection: 'row', alignItems: 'flex-start', gap: spacing.sm, marginBottom: spacing.xs },
  infoRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  progress: { gap: spacing.lg },
  actions: { gap: spacing.sm },
  center: { textAlign: 'center' },
});

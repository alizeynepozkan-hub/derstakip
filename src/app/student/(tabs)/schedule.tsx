/**
 * PROGRAMIM (/student/schedule)
 * Öğretmenin hazırladığı saat saat günlük program. Gün şeridinde her gün yapılan/toplam görev sayısı görünür.
 * Öğrenci bitirdiği görevleri işaretler (öğretmen de görür). Günlük programı PDF olarak alabilir.
 */
import { Fragment, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { FormMessage } from '@/components/auth';
import { Divider, InlineEmpty, QueryState } from '@/components/common';
import { PlanDaySummary, PlanItemRow, WeekDayStrip, todayString, weekStartOf } from '@/components/plan';
import { Button, Card, Screen } from '@/components/ui';
import { PLAN_KINDS } from '@/constants/plan';
import { colors, radius, spacing, typography } from '@/constants/theme';
import { useAuth } from '@/context/AuthContext';
import { usePlanWeek, useSetPlanItemDone } from '@/hooks/usePlans';
import { exportPdf } from '@/lib/pdf';
import { toTurkishMessage } from '@/services/errors';
import { parseLocalDate } from '@/utils/date';
import { formatLongDate } from '@/utils/format';
import { sortPlanItems, timeToMinutes } from '@/utils/plan';
import { buildDayPlanHtml } from '@/utils/planHtml';

export default function StudentScheduleScreen() {
  const { user } = useAuth();
  const [date, setDate] = useState(todayString);
  const week = usePlanWeek(user?.id, weekStartOf(date));
  const weekItems = week.data ?? [];
  const dayItems = sortPlanItems(weekItems.filter((it) => it.date === date));
  const setDone = useSetPlanItemDone();
  const [error, setError] = useState<string | null>(null);
  const [pdfBusy, setPdfBusy] = useState(false);

  const progress: Record<string, { done: number; total: number }> = {};
  for (const it of weekItems) {
    if (!PLAN_KINDS[it.kind].checkable) continue;
    const p = (progress[it.date] ??= { done: 0, total: 0 });
    p.total += 1;
    if (it.doneAt) p.done += 1;
  }

  // Bugünse şu an devam eden blok vurgulanır.
  const now = new Date();
  const nowMinutes = now.getHours() * 60 + now.getMinutes();
  const isToday = date === todayString();
  const currentId = isToday
    ? dayItems.find((it) => it.endTime && timeToMinutes(it.startTime) <= nowMinutes && nowMinutes < timeToMinutes(it.endTime))?.id
    : undefined;

  const toggle = (id: string, done: boolean) => {
    setError(null);
    setDone.mutate({ id, done }, { onError: (e) => setError(toTurkishMessage(e)) });
  };

  const handlePdf = async () => {
    setError(null);
    setPdfBusy(true);
    try {
      await exportPdf(buildDayPlanHtml(dayItems, date, user?.fullName ?? '', ''), 'Günlük program');
    } catch (e) {
      setError(toTurkishMessage(e));
    } finally {
      setPdfBusy(false);
    }
  };

  return (
    <Screen onRefresh={week.refetch} refreshing={week.isRefetching}>
      <View style={styles.headerText}>
        <Text style={typography.title}>Programım</Text>
        <Text style={typography.caption}>Öğretmeninin hazırladığı günlük çalışma programı</Text>
      </View>

      <Card>
        <WeekDayStrip selected={date} onSelect={setDate} progress={progress} />
      </Card>

      {error && <FormMessage type="error" text={error} />}

      <Card style={styles.dayCard}>
        <Text style={typography.heading}>{formatLongDate(parseLocalDate(date))}</Text>
        <QueryState isLoading={week.isLoading} error={!week.data ? week.error : null} onRetry={week.refetch} />
        {week.data && dayItems.length === 0 && <InlineEmpty icon="calendar-clear-outline" text="Bu gün için programın yok." />}
        {dayItems.length > 0 && (
          <>
            <PlanDaySummary items={dayItems} showProgress />
            <View>
              {dayItems.map((it, i) => (
                <Fragment key={it.id}>
                  {i > 0 && <Divider />}
                  <View style={it.id === currentId ? styles.current : undefined}>
                    {it.id === currentId && <Text style={styles.nowLabel}>ŞU AN</Text>}
                    <PlanItemRow
                      item={it}
                      onToggleDone={() => toggle(it.id, !it.doneAt)}
                      toggling={setDone.isPending && setDone.variables?.id === it.id}
                    />
                  </View>
                </Fragment>
              ))}
            </View>
          </>
        )}
      </Card>

      {dayItems.length > 0 && <Button title="Günün Programını PDF Olarak Al" variant="secondary" onPress={handlePdf} loading={pdfBusy} />}
    </Screen>
  );
}

const styles = StyleSheet.create({
  headerText: { gap: 2 },
  dayCard: { gap: spacing.md },
  current: { marginHorizontal: -spacing.sm, paddingHorizontal: spacing.sm, borderRadius: radius.md, backgroundColor: colors.primarySoft },
  nowLabel: { fontSize: 10, fontWeight: '800', letterSpacing: 1, color: colors.primary, marginTop: spacing.sm },
});

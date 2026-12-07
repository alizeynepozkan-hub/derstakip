/**
 * ÖDEVLERİM (/student/homework)
 * Öğrenciye verilen ödevler: yapılacak / geciken / tamamlanan filtreleri.
 * Ödeve dokununca çözülen soru sayısını girme ve tamamlandı işaretleme sayfası açılır.
 */
import { useRouter } from 'expo-router';
import { Fragment, useMemo, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { Divider, FilterTabs, HomeworkItem, InlineEmpty, QueryState } from '@/components/common';
import { Card, EmptyState, Screen } from '@/components/ui';
import { StudentVideoList } from '@/components/videos';
import { typography } from '@/constants/theme';
import { useHomeworkList } from '@/hooks/useHomework';
import { useVideoAssignments } from '@/hooks/useVideos';
import { countByFilter, matchesFilter, sortHomework, type HomeworkFilter } from '@/utils/homework';

const EMPTY_TEXT: Record<HomeworkFilter, string> = {
  open: 'Yapılacak ödevin yok. Harika!',
  late: 'Geciken ödevin yok.',
  completed: 'Henüz tamamladığın ödev yok.',
  all: 'Ödev yok.',
};

export default function StudentHomeworkScreen() {
  const router = useRouter();
  const { data, isLoading, error, refetch, isRefetching } = useHomeworkList();
  const videos = useVideoAssignments();
  const [kind, setKind] = useState<'tasks' | 'videos'>('tasks');
  const [filter, setFilter] = useState<HomeworkFilter>('open');

  const counts = useMemo(() => countByFilter(data ?? []), [data]);
  const visible = useMemo(() => sortHomework((data ?? []).filter((h) => matchesFilter(h, filter))), [data, filter]);
  const videosToWatch = videos.data?.filter((v) => !v.watchedAt).length;

  return (
    <Screen
      onRefresh={() => (kind === 'tasks' ? refetch() : videos.refetch())}
      refreshing={kind === 'tasks' ? isRefetching : videos.isRefetching}
    >
      <View style={styles.header}>
        <Text style={typography.title}>Ödevlerim</Text>
        {kind === 'tasks' && data && !!data.length && (
          <Text style={typography.caption}>{counts.open ? `${counts.open} ödevin seni bekliyor` : 'Tüm ödevlerini bitirdin'}</Text>
        )}
        {kind === 'videos' && <Text style={typography.caption}>{'Videoya dokun, YouTube\'da izle; bitince "İzledim" kutusunu işaretle.'}</Text>}
      </View>

      <FilterTabs<'tasks' | 'videos'>
        value={kind}
        onChange={setKind}
        tabs={[
          { key: 'tasks', label: 'Soru Ödevleri', count: counts.open || undefined },
          { key: 'videos', label: 'Videolar', count: videosToWatch || undefined },
        ]}
      />

      {kind === 'videos' && <StudentVideoList />}

      {kind === 'tasks' && <QueryState isLoading={isLoading} error={!data ? error : null} onRetry={refetch} />}

      {kind === 'tasks' && data && data.length === 0 && (
        <Card>
          <EmptyState
            icon="clipboard-outline"
            title="Henüz ödevin yok"
            description="Öğretmenin sana ödev verdiğinde burada görünecek. Çözdüğün soru sayısını buradan gireceksin."
          />
        </Card>
      )}

      {kind === 'tasks' && data && data.length > 0 && (
        <>
          <FilterTabs<HomeworkFilter>
            value={filter}
            onChange={setFilter}
            tabs={[
              { key: 'open', label: 'Yapılacak', count: counts.open },
              { key: 'late', label: 'Geciken', count: counts.late },
              { key: 'completed', label: 'Tamamlanan', count: counts.completed },
            ]}
          />
          <Card>
            {visible.length === 0 && <InlineEmpty icon="checkmark-done-outline" text={EMPTY_TEXT[filter]} />}
            {visible.map((hw, i) => (
              <Fragment key={hw.id}>
                {i > 0 && <Divider />}
                <HomeworkItem homework={hw} showDueDate onPress={() => router.push({ pathname: '/student/homework/[id]', params: { id: hw.id } })} />
              </Fragment>
            ))}
          </Card>
        </>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  header: { gap: 2 },
});

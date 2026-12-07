/**
 * ÖDEVLER (/teacher/homework)
 * Öğretmenin verdiği tüm ödevler: durum filtresi (bekleyen / geciken / tamamlanan / tümü),
 * başlık / ders / öğrenci adına göre arama, yeni ödev verme ve ödeve dokunarak düzenleme.
 */
import { useRouter } from 'expo-router';
import { Fragment, useMemo, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { Divider, FilterTabs, HomeworkItem, InlineEmpty, QueryState } from '@/components/common';
import { Button, Card, EmptyState, Screen, TextField } from '@/components/ui';
import { TeacherVideoAssignments } from '@/components/videos';
import { spacing, typography } from '@/constants/theme';
import { useHomeworkList } from '@/hooks/useHomework';
import { useVideoAssignments } from '@/hooks/useVideos';
import { countByFilter, matchesFilter, sortHomework, type HomeworkFilter } from '@/utils/homework';

const EMPTY_TEXT: Record<HomeworkFilter, string> = {
  open: 'Bekleyen ödev yok.',
  late: 'Geciken ödev yok.',
  completed: 'Henüz tamamlanan ödev yok.',
  all: 'Ödev yok.',
};

const normalize = (s: string) => s.toLocaleLowerCase('tr-TR').trim();

export default function TeacherHomeworkScreen() {
  const router = useRouter();
  const { data, isLoading, error, refetch, isRefetching } = useHomeworkList();
  const videos = useVideoAssignments();
  const [kind, setKind] = useState<'tasks' | 'videos'>('tasks');
  const [filter, setFilter] = useState<HomeworkFilter>('open');
  const [search, setSearch] = useState('');

  const counts = useMemo(() => countByFilter(data ?? []), [data]);
  const visible = useMemo(() => {
    const q = normalize(search);
    return sortHomework(
      (data ?? []).filter(
        (h) => matchesFilter(h, filter) && (!q || [h.title, h.subject, h.studentName ?? ''].some((v) => normalize(v).includes(q))),
      ),
    );
  }, [data, filter, search]);

  const newHomework = () => router.push('/teacher/homework-form');

  return (
    <Screen
      onRefresh={() => (kind === 'tasks' ? refetch() : videos.refetch())}
      refreshing={kind === 'tasks' ? isRefetching : videos.isRefetching}
    >
      <View style={styles.header}>
        <View style={styles.headerText}>
          <Text style={typography.title}>Ödevler</Text>
          {kind === 'tasks' && data && (
            <Text style={typography.caption}>{data.length ? `${counts.open} bekleyen · ${counts.late} geciken` : 'Henüz ödev vermedin'}</Text>
          )}
          {kind === 'videos' && <Text style={typography.caption}>YouTube video ödevleri</Text>}
        </View>
        {kind === 'tasks' && !!data?.length && <Button title="+ Ödev Ver" onPress={newHomework} style={styles.addButton} />}
      </View>

      <FilterTabs<'tasks' | 'videos'>
        value={kind}
        onChange={setKind}
        tabs={[
          { key: 'tasks', label: 'Soru Ödevleri', count: data?.length },
          { key: 'videos', label: 'Video Ödevleri', count: videos.data?.length },
        ]}
      />

      {kind === 'videos' && <TeacherVideoAssignments />}

      {kind === 'tasks' && <QueryState isLoading={isLoading} error={!data ? error : null} onRetry={refetch} />}

      {kind === 'tasks' && data && data.length === 0 && (
        <Card>
          <EmptyState
            icon="create-outline"
            title="İlk ödevini ver"
            description="Bir veya birden fazla öğrencine aynı anda ödev verebilirsin. Öğrencilerin çözdükleri soru sayısını girdikçe ilerlemeyi burada görürsün."
          />
          <Button title="Ödev Ver" onPress={newHomework} />
        </Card>
      )}

      {kind === 'tasks' && data && data.length > 0 && (
        <>
          <FilterTabs<HomeworkFilter>
            value={filter}
            onChange={setFilter}
            tabs={[
              { key: 'open', label: 'Bekleyen', count: counts.open },
              { key: 'late', label: 'Geciken', count: counts.late },
              { key: 'completed', label: 'Tamamlanan', count: counts.completed },
              { key: 'all', label: 'Tümü', count: counts.all },
            ]}
          />
          <TextField
            label="Ara"
            placeholder="Ödev, ders veya öğrenci adı"
            value={search}
            onChangeText={setSearch}
            autoCorrect={false}
            clearButtonMode="while-editing"
          />
          <Card>
            {visible.length === 0 && (
              <InlineEmpty icon="clipboard-outline" text={search.trim() ? `"${search.trim()}" ile eşleşen ödev yok.` : EMPTY_TEXT[filter]} />
            )}
            {visible.map((hw, i) => (
              <Fragment key={hw.id}>
                {i > 0 && <Divider />}
                <HomeworkItem
                  homework={hw}
                  showDueDate
                  onPress={() => router.push({ pathname: '/teacher/homework-form', params: { id: hw.id } })}
                />
              </Fragment>
            ))}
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

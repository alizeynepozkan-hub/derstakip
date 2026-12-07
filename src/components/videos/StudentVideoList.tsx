/**
 * Öğrencinin video ödevleri: izlenecek / izlenen filtresi ve "İzledim" işaretleme.
 * limit verilirse (ana sayfa) sadece izlenmemiş ilk birkaç video gösterilir, filtre gizlenir.
 */
import { useMemo, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { FormMessage } from '@/components/auth';
import { FilterTabs, InlineEmpty, QueryState } from '@/components/common';
import { Card, EmptyState } from '@/components/ui';
import { spacing } from '@/constants/theme';
import { useSetVideoWatched, useVideoAssignments } from '@/hooks/useVideos';
import { toTurkishMessage } from '@/services/errors';
import type { VideoAssignment } from '@/types';

import { StudentVideoCard } from './StudentVideoCard';

type Filter = 'todo' | 'watched';

/** İzlenmeyenler: son tarihi yakın olan önce, tarihsizler en sonda. İzlenenler: en son izlenen önce. */
function sortVideos(list: VideoAssignment[], filter: Filter) {
  return [...list].sort((a, b) =>
    filter === 'watched'
      ? (b.watchedAt ?? '').localeCompare(a.watchedAt ?? '')
      : (a.dueDate ?? '9999').localeCompare(b.dueDate ?? '9999') || b.createdAt.localeCompare(a.createdAt),
  );
}

export function StudentVideoList({ limit }: { limit?: number }) {
  const { data, isLoading, error, refetch } = useVideoAssignments();
  const setWatched = useSetVideoWatched();
  const [filter, setFilter] = useState<Filter>('todo');
  const [busyId, setBusyId] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  const all = useMemo(() => data ?? [], [data]);
  const todo = all.filter((v) => !v.watchedAt);
  const activeFilter: Filter = limit ? 'todo' : filter;
  const visible = useMemo(
    () => sortVideos(all.filter((v) => (activeFilter === 'watched') === !!v.watchedAt), activeFilter).slice(0, limit),
    [all, activeFilter, limit],
  );

  const toggle = async (v: VideoAssignment) => {
    setActionError(null);
    setBusyId(v.id);
    try {
      await setWatched.mutateAsync({ id: v.id, watched: !v.watchedAt });
    } catch (e) {
      setActionError(toTurkishMessage(e));
    } finally {
      setBusyId(null);
    }
  };

  if (!data) return <QueryState isLoading={isLoading} error={error} onRetry={refetch} />;

  if (all.length === 0) {
    if (limit) return null; // Ana sayfada boş bölüm gösterilmez
    return (
      <Card>
        <EmptyState
          icon="logo-youtube"
          title="Video ödevin yok"
          description="Öğretmenin sana izlemen için video verdiğinde burada görünecek. İzledikten sonra 'İzledim' kutusunu işaretle."
        />
      </Card>
    );
  }

  return (
    <View style={styles.wrap}>
      {actionError && <FormMessage type="error" text={actionError} />}
      {!limit && (
        <FilterTabs<Filter>
          value={filter}
          onChange={setFilter}
          tabs={[
            { key: 'todo', label: 'İzlenecek', count: todo.length },
            { key: 'watched', label: 'İzlendi', count: all.length - todo.length },
          ]}
        />
      )}
      {visible.length === 0 && (
        <Card>
          <InlineEmpty
            icon="checkmark-done-outline"
            text={activeFilter === 'todo' ? 'İzlenecek videon kalmadı. Harika!' : 'Henüz izlendi olarak işaretlediğin video yok.'}
          />
        </Card>
      )}
      {visible.map((v) => (
        <StudentVideoCard key={v.id} video={v} busy={busyId === v.id} onToggleWatched={() => toggle(v)} />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: spacing.md },
});

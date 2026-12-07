/**
 * Öğretmenin video ödevleri listesi (Ödevler sekmesi > Video ve öğrenci detay sayfası).
 * Videolar gruplanır: her kartta videoyu alan öğrenciler ve izleyip izlemedikleri görünür.
 * Filtre: izlenmeyi bekleyen (en az bir öğrenci izlemedi) / tamamı izlendi / tümü.
 */
import { useRouter } from 'expo-router';
import { useMemo, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { FormMessage } from '@/components/auth';
import { FilterTabs, InlineEmpty, QueryState } from '@/components/common';
import { Button, Card, EmptyState } from '@/components/ui';
import { spacing } from '@/constants/theme';
import { useDeleteVideoAssignment, useVideoAssignments } from '@/hooks/useVideos';
import { toTurkishMessage } from '@/services/errors';
import type { VideoAssignment } from '@/types';
import { confirmAction } from '@/utils/confirm';

import { TeacherVideoGroup } from './TeacherVideoGroup';

type VideoFilter = 'pending' | 'watched' | 'all';

/** Aynı videonun ödevlerini bir araya toplar (en yeni ödev en üstte). */
function groupByVideo(assignments: VideoAssignment[]): VideoAssignment[][] {
  const map = new Map<string, VideoAssignment[]>();
  for (const a of assignments) map.set(a.videoId, [...(map.get(a.videoId) ?? []), a]);
  return [...map.values()].map((g) => g.sort((x, y) => (x.studentName ?? '').localeCompare(y.studentName ?? '', 'tr')));
}

interface TeacherVideoAssignmentsProps {
  /** Verilirse sadece bu öğrencinin video ödevleri gösterilir (öğrenci detay sayfası). */
  studentId?: string;
}

export function TeacherVideoAssignments({ studentId }: TeacherVideoAssignmentsProps) {
  const router = useRouter();
  const { data, isLoading, error, refetch } = useVideoAssignments();
  const remove = useDeleteVideoAssignment();
  const [filter, setFilter] = useState<VideoFilter>('pending');
  const [actionError, setActionError] = useState<string | null>(null);

  const groups = useMemo(() => groupByVideo((data ?? []).filter((a) => !studentId || a.studentId === studentId)), [data, studentId]);
  const isDone = (g: VideoAssignment[]) => g.every((a) => a.watchedAt);
  const counts = {
    pending: groups.filter((g) => !isDone(g)).length,
    watched: groups.filter(isDone).length,
    all: groups.length,
  };
  const visible = groups.filter((g) => filter === 'all' || (filter === 'watched') === isDone(g));
  const openLibrary = () => router.push('/teacher/videos');

  const handleRemove = async (a: VideoAssignment) => {
    const ok = await confirmAction(
      'Video ödevini geri al',
      `"${a.title}" videosu ${a.studentName ?? 'öğrencinin'} ödevlerinden kaldırılacak.`,
      'Geri al',
    );
    if (!ok) return;
    setActionError(null);
    try {
      await remove.mutateAsync(a.id);
    } catch (e) {
      setActionError(toTurkishMessage(e));
    }
  };

  if (!data) return <QueryState isLoading={isLoading} error={error} onRetry={refetch} />;

  if (groups.length === 0) {
    return (
      <Card>
        <EmptyState
          icon="logo-youtube"
          title={studentId ? 'Video ödevi yok' : 'İlk video ödevini ver'}
          description="Video kütüphanene YouTube playlist'lerini ekle, videoları seçip öğrencilerine ver. Öğrenci izleyince burada ✓ görürsün."
        />
        <Button title="Video Kütüphanem" onPress={openLibrary} />
      </Card>
    );
  }

  return (
    <View style={styles.wrap}>
      {actionError && <FormMessage type="error" text={actionError} />}
      {!studentId && <Button title="Video Kütüphanem" variant="secondary" onPress={openLibrary} />}
      <FilterTabs<VideoFilter>
        value={filter}
        onChange={setFilter}
        tabs={[
          { key: 'pending', label: 'İzlenmeyen', count: counts.pending },
          { key: 'watched', label: 'İzlendi', count: counts.watched },
          { key: 'all', label: 'Tümü', count: counts.all },
        ]}
      />
      {visible.length === 0 && (
        <Card>
          <InlineEmpty icon="checkmark-done-outline" text={filter === 'pending' ? 'Tüm videolar izlendi.' : 'Henüz izlenen video yok.'} />
        </Card>
      )}
      {visible.map((g) => (
        <TeacherVideoGroup key={g[0].videoId} assignments={g} onRemove={handleRemove} hideStudents={!!studentId} />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: spacing.md },
});

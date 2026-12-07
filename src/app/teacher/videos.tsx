/**
 * VİDEO KÜTÜPHANEM (/teacher/videos) — sadece öğretmen görür.
 * - YouTube playlist linki eklenir; playlist'ler sekme olarak listelenir (kaldırılabilir).
 * - Seçili playlist'in tüm videoları YouTube'dan okunur (başlık, kapak, süre); arama yapılabilir.
 * - Videolara dokunarak seçilir (farklı playlist'lerden de), alttaki "Öğrenciye Ver" ile öğrencilere verilir.
 *   Her videonun altında kimlere verildiği görünür.
 */
import { Ionicons } from '@expo/vector-icons';
import { Stack } from 'expo-router';
import { useMemo, useState } from 'react';
import { FlatList, Pressable, RefreshControl, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { FormMessage } from '@/components/auth';
import { FilterTabs, QueryState } from '@/components/common';
import { Button, Card, EmptyState, TextField } from '@/components/ui';
import { AssignVideosModal, VideoThumbnail, type AssignOptions } from '@/components/videos';
import { colors, shadow, spacing, typography } from '@/constants/theme';
import { useAuth } from '@/context/AuthContext';
import { useStudents } from '@/hooks/useStudents';
import { useAddPlaylist, useAssignVideos, usePlaylists, usePlaylistVideos, useRemovePlaylist, useVideoAssignments } from '@/hooks/useVideos';
import { toTurkishMessage } from '@/services/errors';
import type { PlaylistVideo } from '@/types';
import { confirmAction } from '@/utils/confirm';
import { formatDuration } from '@/utils/format';

type SelectedVideo = PlaylistVideo & { playlistTitle: string };

const normalize = (s: string) => s.toLocaleLowerCase('tr-TR').trim();

export default function TeacherVideoLibraryScreen() {
  const { user } = useAuth();
  const playlists = usePlaylists();
  const students = useStudents();
  const assignments = useVideoAssignments();
  const addPlaylist = useAddPlaylist();
  const removePlaylist = useRemovePlaylist();
  const assignVideos = useAssignVideos();

  const [url, setUrl] = useState('');
  const [addError, setAddError] = useState<string | null>(null);
  const [chosenId, setChosenId] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [selected, setSelected] = useState<Map<string, SelectedVideo>>(new Map());
  const [modalOpen, setModalOpen] = useState(false);
  const [modalKey, setModalKey] = useState(0);
  const [assignError, setAssignError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const list = playlists.data ?? [];
  const current = list.find((p) => p.id === chosenId) ?? list[0];
  const videos = usePlaylistVideos(current?.youtubePlaylistId);

  // Hangi video kimlere verildi: videoId -> öğrenci adları
  const assignedTo = useMemo(() => {
    const map = new Map<string, string[]>();
    for (const a of assignments.data ?? []) map.set(a.videoId, [...(map.get(a.videoId) ?? []), (a.studentName ?? '').split(' ')[0]]);
    return map;
  }, [assignments.data]);

  const visible = useMemo(() => {
    const q = normalize(search);
    const all = videos.data?.videos ?? [];
    return q ? all.filter((v) => normalize(v.title).includes(q)) : all;
  }, [videos.data, search]);

  const handleAdd = async () => {
    setAddError(null);
    setNotice(null);
    if (!url.includes('list=') && !/^[A-Za-z0-9_-]{10,64}$/.test(url.trim())) {
      setAddError('Playlist linkini yapıştır. YouTube\'da playlist\'i açıp Paylaş > Bağlantıyı kopyala; link "list=" içermelidir.');
      return;
    }
    try {
      const { playlist, youtube } = await addPlaylist.mutateAsync(url);
      setUrl('');
      setChosenId(playlist.id);
      setNotice(`"${playlist.title}" eklendi · ${youtube.videos.length} video${youtube.truncated ? ' (ilk 500 video gösteriliyor)' : ''}`);
    } catch (e) {
      setAddError(toTurkishMessage(e));
    }
  };

  const handleRemovePlaylist = async () => {
    if (!current) return;
    const ok = await confirmAction(
      'Playlist\'i kaldır',
      `"${current.title}" kütüphanenden kaldırılacak. Bu playlist'ten öğrencilere verdiğin video ödevleri silinmez.`,
      'Kaldır',
    );
    if (!ok) return;
    try {
      await removePlaylist.mutateAsync(current.id);
      setChosenId(null);
    } catch (e) {
      setAddError(toTurkishMessage(e));
    }
  };

  const toggle = (v: PlaylistVideo) =>
    setSelected((prev) => {
      const next = new Map(prev);
      if (next.has(v.videoId)) next.delete(v.videoId);
      else next.set(v.videoId, { ...v, playlistTitle: current?.title ?? '' });
      return next;
    });

  const handleAssign = async (options: AssignOptions) => {
    setAssignError(null);
    try {
      const result = await assignVideos.mutateAsync({ teacherId: user!.id, videos: [...selected.values()], ...options });
      setModalOpen(false);
      setModalKey((k) => k + 1); // Pencere bir sonraki açılışta temiz başlar
      setSelected(new Map());
      setNotice(
        `${result.created} video ödevi verildi.` +
          (result.skipped ? ` ${result.skipped} tanesi öğrenciye daha önce verildiği için atlandı.` : ''),
      );
    } catch (e) {
      setAssignError(toTurkishMessage(e));
    }
  };

  const header = (
    <View style={styles.headerContent}>
      {notice && <FormMessage type="info" text={notice} />}

      <Card style={styles.addCard}>
        <TextField
          label="YouTube playlist linki ekle"
          placeholder="https://www.youtube.com/playlist?list=..."
          value={url}
          onChangeText={setUrl}
          autoCapitalize="none"
          autoCorrect={false}
          keyboardType="url"
          error={addError ?? undefined}
        />
        <Button title="Playlist Ekle" variant="secondary" onPress={handleAdd} loading={addPlaylist.isPending} disabled={!url.trim()} />
        <View style={styles.privacy}>
          <Ionicons name="lock-closed-outline" size={13} color={colors.textMuted} />
          <Text style={typography.caption}>Kütüphaneni sadece sen görürsün. Öğrenciler yalnızca onlara verdiğin videoları görür.</Text>
        </View>
      </Card>

      <QueryState isLoading={playlists.isLoading} error={!playlists.data ? playlists.error : null} onRetry={playlists.refetch} />

      {playlists.data && list.length === 0 && (
        <Card>
          <EmptyState
            icon="logo-youtube"
            title="Henüz playlist eklemedin"
            description="YouTube'da öğrencilerine izletmek istediğin videoları bir playlist'te topla, linkini yukarıya yapıştır."
          />
        </Card>
      )}

      {current && (
        <>
          <FilterTabs value={current.id} onChange={setChosenId} tabs={list.map((p) => ({ key: p.id, label: p.title || 'Playlist' }))} />
          <View style={styles.playlistHeader}>
            <View style={styles.flex}>
              <Text style={typography.subheading} numberOfLines={1}>
                {current.title}
              </Text>
              <Text style={typography.caption}>
                {current.channelTitle}
                {videos.data ? ` · ${videos.data.videos.length} video` : ''}
              </Text>
            </View>
            <Pressable hitSlop={8} onPress={handleRemovePlaylist} accessibilityRole="button">
              <Text style={styles.removeLink}>Kaldır</Text>
            </Pressable>
          </View>
          {videos.data && videos.data.videos.length > 0 && (
            <TextField label="Videolarda ara" placeholder="Video başlığı" value={search} onChangeText={setSearch} autoCorrect={false} />
          )}
          <QueryState isLoading={videos.isLoading} error={!videos.data ? videos.error : null} onRetry={videos.refetch} />
          {videos.data && visible.length === 0 && (
            <Text style={[typography.caption, styles.center]}>{search ? 'Aramayla eşleşen video yok.' : 'Bu playlist\'te video yok.'}</Text>
          )}
          {visible.length > 0 && <Text style={typography.caption}>Ödev vermek istediğin videolara dokunarak seç.</Text>}
        </>
      )}
    </View>
  );

  return (
    <View style={styles.flex}>
      <Stack.Screen options={{ title: 'Video Kütüphanem' }} />
      <FlatList
        data={current ? visible : []}
        keyExtractor={(v) => v.videoId}
        ListHeaderComponent={header}
        contentContainerStyle={styles.list}
        keyboardShouldPersistTaps="handled"
        refreshControl={
          <RefreshControl
            refreshing={videos.isRefetching}
            onRefresh={() => {
              playlists.refetch();
              videos.refetch();
            }}
            tintColor={colors.primary}
          />
        }
        renderItem={({ item }) => {
          const isSelected = selected.has(item.videoId);
          const given = assignedTo.get(item.videoId);
          return (
            <Pressable
              accessibilityRole="checkbox"
              accessibilityState={{ checked: isSelected }}
              onPress={() => toggle(item)}
              style={({ pressed }) => [styles.videoRow, isSelected && styles.videoRowSelected, pressed && styles.pressed]}
            >
              <VideoThumbnail uri={item.thumbnailUrl} durationSeconds={item.durationSeconds} width={128} selected={isSelected} />
              <View style={styles.flex}>
                <Text style={styles.videoTitle} numberOfLines={3}>
                  {item.title}
                </Text>
                {!!item.durationSeconds && <Text style={typography.caption}>{formatDuration(item.durationSeconds)}</Text>}
                {given && (
                  <Text style={styles.given} numberOfLines={1}>
                    ✓ Verildi: {given.join(', ')}
                  </Text>
                )}
              </View>
            </Pressable>
          );
        }}
      />

      {selected.size > 0 && (
        <SafeAreaView edges={['bottom']} style={styles.bottomBar}>
          <View style={styles.flex}>
            <Text style={styles.bottomTitle}>{selected.size} video seçildi</Text>
            <Pressable hitSlop={8} onPress={() => setSelected(new Map())}>
              <Text style={styles.clearLink}>Seçimi temizle</Text>
            </Pressable>
          </View>
          <Button
            title="Öğrenciye Ver"
            onPress={() => {
              setAssignError(null);
              setModalOpen(true);
            }}
            style={styles.assignButton}
          />
        </SafeAreaView>
      )}

      <AssignVideosModal
        key={modalKey}
        visible={modalOpen}
        videoCount={selected.size}
        students={students.data ?? []}
        saving={assignVideos.isPending}
        error={assignError}
        onClose={() => setModalOpen(false)}
        onSubmit={handleAssign}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1, gap: 2 },
  list: { padding: spacing.lg, paddingBottom: 120, gap: spacing.sm, backgroundColor: colors.background, flexGrow: 1 },
  headerContent: { gap: spacing.lg, marginBottom: spacing.sm },
  addCard: { gap: spacing.md },
  privacy: { flexDirection: 'row', gap: spacing.xs + 2, alignItems: 'flex-start' },
  playlistHeader: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  removeLink: { fontSize: 13, fontWeight: '600', color: colors.danger },
  center: { textAlign: 'center' },
  videoRow: {
    flexDirection: 'row',
    gap: spacing.md,
    padding: spacing.sm,
    borderRadius: 12,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  videoRowSelected: { borderColor: colors.primary, backgroundColor: colors.primarySoft },
  pressed: { opacity: 0.75 },
  videoTitle: { fontSize: 14, fontWeight: '600', color: colors.text },
  given: { fontSize: 12, fontWeight: '600', color: colors.success, marginTop: 'auto' },
  bottomBar: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.md,
    paddingBottom: spacing.md,
    backgroundColor: colors.surface,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.border,
    ...shadow,
  },
  bottomTitle: { fontSize: 15, fontWeight: '700', color: colors.text },
  clearLink: { fontSize: 13, color: colors.primary, fontWeight: '600' },
  assignButton: { height: 46 },
});

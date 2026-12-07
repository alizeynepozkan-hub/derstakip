/**
 * Öğrencinin video ödevi kartı: kapak (dokununca YouTube'da açılır), başlık, öğretmen notu, son tarih ve
 * büyük "İzledim" onay kutusu. Öğrenci işareti geri de alabilir.
 */
import { Ionicons } from '@expo/vector-icons';
import { Image, Linking, Pressable, StyleSheet, Text, View } from 'react-native';

import { Badge, Card } from '@/components/ui';
import { colors, radius, spacing } from '@/constants/theme';
import { youtubeWatchUrl } from '@/services/videos';
import type { VideoAssignment } from '@/types';
import { toDateString } from '@/utils/date';
import { formatDueLabel, formatDuration, formatShortDate } from '@/utils/format';

interface StudentVideoCardProps {
  video: VideoAssignment;
  onToggleWatched: () => void;
  busy?: boolean;
}

export function StudentVideoCard({ video, onToggleWatched, busy }: StudentVideoCardProps) {
  const watched = !!video.watchedAt;
  const late = !watched && !!video.dueDate && video.dueDate < toDateString(new Date());

  return (
    <Card style={styles.card}>
      <Pressable
        accessibilityRole="link"
        accessibilityLabel={`${video.title} videosunu YouTube'da izle`}
        onPress={() => Linking.openURL(youtubeWatchUrl(video.videoId))}
        style={({ pressed }) => [styles.thumb, pressed && styles.pressed]}
      >
        <Image source={{ uri: video.thumbnailUrl }} style={StyleSheet.absoluteFill} resizeMode="cover" accessibilityIgnoresInvertColors />
        <View style={styles.playCenter}>
          <View style={styles.play}>
            <Ionicons name="logo-youtube" size={30} color={colors.white} />
          </View>
        </View>
        {!!video.durationSeconds && (
          <View style={styles.duration}>
            <Text style={styles.durationText}>{formatDuration(video.durationSeconds)}</Text>
          </View>
        )}
      </Pressable>

      <View style={styles.body}>
        <View style={styles.titleRow}>
          <Text style={styles.title} numberOfLines={2}>
            {video.title}
          </Text>
          {watched ? (
            <Badge label="İzlendi" color={colors.success} backgroundColor={colors.successSoft} />
          ) : video.dueDate ? (
            <Badge
              label={formatDueLabel(video.dueDate)}
              color={late ? colors.danger : colors.info}
              backgroundColor={late ? colors.dangerSoft : colors.infoSoft}
            />
          ) : null}
        </View>
        <Text style={styles.meta} numberOfLines={1}>
          {[video.teacherName, video.playlistTitle].filter(Boolean).join(' · ')}
        </Text>
        {!!video.note && (
          <View style={styles.note}>
            <Ionicons name="chatbox-ellipses-outline" size={14} color={colors.primary} />
            <Text style={styles.noteText}>{video.note}</Text>
          </View>
        )}

        <Pressable
          accessibilityRole="checkbox"
          accessibilityState={{ checked: watched, busy }}
          disabled={busy}
          onPress={onToggleWatched}
          style={({ pressed }) => [styles.check, watched && styles.checkOn, pressed && styles.pressed, busy && styles.busy]}
        >
          <View style={[styles.box, watched && styles.boxOn]}>{watched && <Ionicons name="checkmark" size={18} color={colors.white} />}</View>
          <Text style={[styles.checkText, watched && styles.checkTextOn]}>
            {watched ? `İzledim · ${formatShortDate(toDateString(new Date(video.watchedAt!)))}` : 'İzledim olarak işaretle'}
          </Text>
        </Pressable>
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  card: { padding: 0, overflow: 'hidden' },
  thumb: { width: '100%', aspectRatio: 16 / 9, backgroundColor: colors.border },
  pressed: { opacity: 0.8 },
  playCenter: { position: 'absolute', top: 0, right: 0, bottom: 0, left: 0, alignItems: 'center', justifyContent: 'center' },
  play: { backgroundColor: colors.danger, borderRadius: radius.md, paddingHorizontal: 14, paddingVertical: 6 },
  duration: { position: 'absolute', right: 8, bottom: 8, backgroundColor: colors.overlay, borderRadius: 4, paddingHorizontal: 6, paddingVertical: 2 },
  durationText: { color: colors.white, fontSize: 12, fontWeight: '600' },
  body: { padding: spacing.lg, gap: spacing.sm },
  titleRow: { flexDirection: 'row', alignItems: 'flex-start', gap: spacing.sm },
  title: { flex: 1, fontSize: 16, fontWeight: '700', color: colors.text },
  meta: { fontSize: 13, color: colors.textMuted },
  note: { flexDirection: 'row', gap: spacing.xs + 2, backgroundColor: colors.primarySoft, padding: spacing.sm, borderRadius: radius.sm },
  noteText: { flex: 1, fontSize: 13, color: colors.text, lineHeight: 18 },
  check: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    marginTop: spacing.xs,
    padding: spacing.md,
    borderRadius: radius.md,
    borderWidth: 1.5,
    borderColor: colors.border,
  },
  checkOn: { borderColor: colors.success, backgroundColor: colors.successSoft },
  busy: { opacity: 0.5 },
  box: { width: 26, height: 26, borderRadius: 7, borderWidth: 2, borderColor: colors.textLight, alignItems: 'center', justifyContent: 'center' },
  boxOn: { backgroundColor: colors.success, borderColor: colors.success },
  checkText: { fontSize: 15, fontWeight: '600', color: colors.text },
  checkTextOn: { color: colors.success },
});

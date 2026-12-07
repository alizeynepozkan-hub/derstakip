/**
 * Öğretmenin video ödevleri, video başına gruplanmış kart: kapak, başlık, kaç öğrencinin izlediği ve
 * her öğrencinin durumu (✓ izledi + tarih / izlemedi / gecikti). Öğrenci satırındaki × ile ödev geri alınır.
 */
import { Ionicons } from '@expo/vector-icons';
import { Fragment } from 'react';
import { Linking, Pressable, StyleSheet, Text, View } from 'react-native';

import { Divider } from '@/components/common';
import { Avatar, Card, ProgressBar } from '@/components/ui';
import { colors, spacing } from '@/constants/theme';
import { youtubeWatchUrl } from '@/services/videos';
import type { VideoAssignment } from '@/types';
import { toDateString } from '@/utils/date';
import { formatShortDate } from '@/utils/format';

import { VideoThumbnail } from './VideoThumbnail';

interface TeacherVideoGroupProps {
  assignments: VideoAssignment[]; // Aynı videonun farklı öğrencilere verilmiş ödevleri
  onRemove: (assignment: VideoAssignment) => void;
  /** Öğrenci detay sayfasında öğrenci adı gizlenir (tek öğrenci). */
  hideStudents?: boolean;
}

export function TeacherVideoGroup({ assignments, onRemove, hideStudents }: TeacherVideoGroupProps) {
  const first = assignments[0];
  const watchedCount = assignments.filter((a) => a.watchedAt).length;
  const today = toDateString(new Date());

  return (
    <Card style={styles.card}>
      <View style={styles.top}>
        <Pressable accessibilityRole="link" accessibilityLabel="YouTube'da aç" onPress={() => Linking.openURL(youtubeWatchUrl(first.videoId))}>
          <VideoThumbnail uri={first.thumbnailUrl} durationSeconds={first.durationSeconds} width={120} showPlay />
        </Pressable>
        <View style={styles.info}>
          <Text style={styles.title} numberOfLines={2}>
            {first.title}
          </Text>
          {!!first.playlistTitle && (
            <Text style={styles.meta} numberOfLines={1}>
              {first.playlistTitle}
            </Text>
          )}
          {!hideStudents && (
            <>
              <Text style={[styles.count, watchedCount === assignments.length && styles.countDone]}>
                {watchedCount}/{assignments.length} öğrenci izledi
              </Text>
              <ProgressBar value={watchedCount / assignments.length} height={5} color={colors.success} />
            </>
          )}
        </View>
      </View>

      <View>
        {assignments.map((a, i) => {
          const late = !a.watchedAt && !!a.dueDate && a.dueDate < today;
          return (
            <Fragment key={a.id}>
              {i > 0 && <Divider />}
              <View style={styles.row}>
                {!hideStudents && <Avatar name={a.studentName ?? ''} size={28} />}
                <View style={styles.flex}>
                  {!hideStudents && (
                    <Text style={styles.student} numberOfLines={1}>
                      {a.studentName ?? 'Öğrenci'}
                    </Text>
                  )}
                  <View style={styles.statusRow}>
                    <Ionicons
                      name={a.watchedAt ? 'checkmark-circle' : late ? 'alert-circle' : 'ellipse-outline'}
                      size={15}
                      color={a.watchedAt ? colors.success : late ? colors.danger : colors.textLight}
                    />
                    <Text style={[styles.status, { color: a.watchedAt ? colors.success : late ? colors.danger : colors.textMuted }]}>
                      {a.watchedAt
                        ? `İzledi · ${formatShortDate(toDateString(new Date(a.watchedAt)))}`
                        : late
                          ? `İzlemedi · son tarih ${formatShortDate(a.dueDate!)} geçti`
                          : a.dueDate
                            ? `Henüz izlemedi · son tarih ${formatShortDate(a.dueDate)}`
                            : 'Henüz izlemedi'}
                    </Text>
                  </View>
                </View>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={`${a.studentName ?? 'Öğrenci'} için video ödevini geri al`}
                  hitSlop={10}
                  onPress={() => onRemove(a)}
                >
                  <Ionicons name="close-circle-outline" size={22} color={colors.textLight} />
                </Pressable>
              </View>
            </Fragment>
          );
        })}
      </View>
      {!!first.note && !hideStudents && <Text style={styles.note}>Not: {first.note}</Text>}
    </Card>
  );
}

const styles = StyleSheet.create({
  card: { gap: spacing.md },
  top: { flexDirection: 'row', gap: spacing.md },
  info: { flex: 1, gap: 4 },
  title: { fontSize: 15, fontWeight: '700', color: colors.text },
  meta: { fontSize: 12, color: colors.textMuted },
  count: { fontSize: 12, fontWeight: '600', color: colors.textMuted, marginTop: 'auto' },
  countDone: { color: colors.success },
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, paddingVertical: spacing.sm },
  flex: { flex: 1, gap: 2 },
  student: { fontSize: 14, fontWeight: '600', color: colors.text },
  statusRow: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  status: { fontSize: 13 },
  note: { fontSize: 12, color: colors.textMuted, fontStyle: 'italic' },
});

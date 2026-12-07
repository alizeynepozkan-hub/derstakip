/**
 * YouTube video kapak resmi (16:9) ve sağ altta süre etiketi.
 * selected: seçim işareti (kütüphanede), watched: yeşil "izlendi" işareti.
 */
import { Ionicons } from '@expo/vector-icons';
import { Image, StyleSheet, Text, View } from 'react-native';

import { colors, radius } from '@/constants/theme';
import { formatDuration } from '@/utils/format';

interface VideoThumbnailProps {
  uri: string;
  durationSeconds?: number | null;
  width: number;
  selected?: boolean;
  watched?: boolean;
  showPlay?: boolean;
}

export function VideoThumbnail({ uri, durationSeconds, width, selected, watched, showPlay }: VideoThumbnailProps) {
  return (
    <View style={[styles.box, { width, height: (width * 9) / 16 }]}>
      {!!uri && <Image source={{ uri }} style={StyleSheet.absoluteFill} resizeMode="cover" accessibilityIgnoresInvertColors />}
      {showPlay && (
        <View style={styles.center}>
          <View style={styles.play}>
            <Ionicons name="play" size={width > 150 ? 26 : 16} color={colors.white} />
          </View>
        </View>
      )}
      {!!durationSeconds && (
        <View style={styles.duration}>
          <Text style={styles.durationText}>{formatDuration(durationSeconds)}</Text>
        </View>
      )}
      {(selected || watched) && (
        <View style={[styles.mark, { backgroundColor: selected ? colors.primary : colors.success }]}>
          <Ionicons name="checkmark" size={14} color={colors.white} />
        </View>
      )}
      {selected && <View style={[StyleSheet.absoluteFill, styles.selectedBorder]} />}
    </View>
  );
}

const styles = StyleSheet.create({
  box: { borderRadius: radius.sm, overflow: 'hidden', backgroundColor: colors.border },
  center: { position: 'absolute', top: 0, right: 0, bottom: 0, left: 0, alignItems: 'center', justifyContent: 'center' },
  play: { backgroundColor: colors.overlay, borderRadius: radius.full, padding: 8, paddingLeft: 10 },
  duration: { position: 'absolute', right: 4, bottom: 4, backgroundColor: colors.overlay, borderRadius: 4, paddingHorizontal: 4, paddingVertical: 1 },
  durationText: { color: colors.white, fontSize: 11, fontWeight: '600' },
  mark: { position: 'absolute', left: 4, top: 4, width: 22, height: 22, borderRadius: 11, alignItems: 'center', justifyContent: 'center' },
  selectedBorder: { borderWidth: 3, borderColor: colors.primary, borderRadius: radius.sm },
});

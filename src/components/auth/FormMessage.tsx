/**
 * Formun üstünde gösterilen hata veya bilgi kutusu (örn. "E-posta veya şifre hatalı.").
 */
import { Ionicons } from '@expo/vector-icons';
import { StyleSheet, Text, View } from 'react-native';

import { colors, radius, spacing } from '@/constants/theme';

export function FormMessage({ type, text }: { type: 'error' | 'info'; text: string }) {
  const isError = type === 'error';
  return (
    <View style={[styles.box, { backgroundColor: isError ? colors.dangerSoft : colors.successSoft }]} accessibilityLiveRegion="polite">
      <Ionicons name={isError ? 'alert-circle' : 'mail-unread'} size={18} color={isError ? colors.danger : colors.success} />
      <Text style={[styles.text, { color: isError ? colors.danger : colors.success }]}>{text}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  box: { flexDirection: 'row', gap: spacing.sm, padding: spacing.md, borderRadius: radius.md, alignItems: 'flex-start' },
  text: { flex: 1, fontSize: 14, lineHeight: 20, fontWeight: '500' },
});

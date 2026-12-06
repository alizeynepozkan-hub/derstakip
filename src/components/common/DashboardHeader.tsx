/**
 * Ana sayfaların üst bölümü: tarih, selamlama, kullanıcı adı ve profil rozeti.
 * Öğretmen ve öğrenci panelleri tarafından ortak kullanılır. Rozete dokununca profil açılır.
 */
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Avatar } from '@/components/ui';
import { colors, spacing } from '@/constants/theme';
import { formatLongDate, getGreeting } from '@/utils/format';

interface DashboardHeaderProps {
  name: string;
  subtitle: string;
  /** Profil rozetine dokunulduğunda çalışır (profil sayfasını açar). */
  onAvatarPress?: () => void;
}

export function DashboardHeader({ name, subtitle, onAvatarPress }: DashboardHeaderProps) {
  const firstName = name.split(' ')[0];
  return (
    <View style={styles.row}>
      <View style={styles.texts}>
        <Text style={styles.date}>{formatLongDate()}</Text>
        <Text style={styles.greeting} numberOfLines={1}>
          {getGreeting()}, {firstName} 👋
        </Text>
        <Text style={styles.subtitle}>{subtitle}</Text>
      </View>
      <Pressable onPress={onAvatarPress} hitSlop={8} accessibilityRole="button" accessibilityLabel="Profil">
        <Avatar name={name} size={48} />
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, paddingTop: spacing.sm },
  texts: { flex: 1, gap: 2 },
  date: { fontSize: 13, fontWeight: '600', color: colors.primary, textTransform: 'uppercase', letterSpacing: 0.5 },
  greeting: { fontSize: 24, fontWeight: '700', color: colors.text },
  subtitle: { fontSize: 14, color: colors.textMuted },
});

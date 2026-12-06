/**
 * Profil sayfası içeriği: kullanıcı bilgileri ve çıkış butonu.
 * Öğretmen ve öğrenci profil rotaları bu bileşeni kullanır.
 */
import { StyleSheet, Text, View } from 'react-native';

import { Avatar, Button, Card, Screen } from '@/components/ui';
import { colors, spacing, typography } from '@/constants/theme';
import { useAuth } from '@/context/AuthContext';

const ROLE_LABEL = { teacher: 'Öğretmen', student: 'Öğrenci' } as const;

export function ProfileView() {
  const { user, signOut } = useAuth();
  if (!user) return null;

  return (
    <Screen edges={[]}>
      <Card style={styles.card}>
        <Avatar name={user.fullName} size={72} />
        <View style={styles.texts}>
          <Text style={typography.heading}>{user.fullName}</Text>
          <Text style={typography.caption}>{user.email}</Text>
          <Text style={styles.role}>{ROLE_LABEL[user.role]}</Text>
        </View>
      </Card>
      <Button title="Çıkış Yap" variant="secondary" onPress={signOut} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  card: { alignItems: 'center', gap: spacing.md, paddingVertical: spacing.xxl },
  texts: { alignItems: 'center', gap: 4 },
  role: { marginTop: spacing.xs, fontSize: 13, fontWeight: '600', color: colors.primary },
});

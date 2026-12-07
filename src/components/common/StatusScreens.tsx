/**
 * Tam ekran durum sayfaları:
 * - FullScreenLoader: kayıtlı oturum kontrol edilirken
 * - SetupRequiredScreen: .env.local dosyasında Supabase bilgileri yoksa
 * - ProfileErrorScreen: oturum açık ama profil okunamadıysa (örn. SQL kurulumu yapılmamış)
 */
import { Ionicons } from '@expo/vector-icons';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Button } from '@/components/ui';
import { colors, radius, spacing, typography } from '@/constants/theme';

export function FullScreenLoader() {
  return (
    <View style={styles.center}>
      <View style={styles.logo}>
        <Ionicons name="school" size={30} color={colors.white} />
      </View>
      <ActivityIndicator color={colors.primary} />
    </View>
  );
}

function MessageScreen({ icon, title, children }: { icon: keyof typeof Ionicons.glyphMap; title: string; children: React.ReactNode }) {
  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.box}>
        <View style={styles.iconWrap}>
          <Ionicons name={icon} size={30} color={colors.primary} />
        </View>
        <Text style={[typography.heading, styles.textCenter]}>{title}</Text>
        {children}
      </View>
    </SafeAreaView>
  );
}

export function SetupRequiredScreen() {
  return (
    <MessageScreen icon="construct-outline" title="Supabase bağlantısı gerekli">
      <Text style={[typography.body, styles.textCenter]}>
        Proje klasöründeki <Text style={styles.code}>.env.example</Text> dosyasını{' '}
        <Text style={styles.code}>.env.local</Text> adıyla kopyalayıp Supabase proje adresini ve anon anahtarını yaz.
      </Text>
      <Text style={[typography.caption, styles.textCenter]}>
        Ardından terminalde sunucuyu durdurup <Text style={styles.code}>npx expo start --clear</Text> ile yeniden başlat.
      </Text>
    </MessageScreen>
  );
}

export function ProfileErrorScreen({ message, onRetry, onSignOut }: { message: string; onRetry: () => void; onSignOut: () => void }) {
  return (
    <MessageScreen icon="alert-circle-outline" title="Profil yüklenemedi">
      <Text style={[typography.body, styles.textCenter]}>{message}</Text>
      <View style={styles.buttons}>
        <Button title="Tekrar Dene" onPress={onRetry} />
        <Button title="Çıkış Yap" variant="ghost" onPress={onSignOut} />
      </View>
    </MessageScreen>
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: spacing.xl, backgroundColor: colors.background },
  logo: { width: 64, height: 64, borderRadius: radius.xl, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center' },
  safe: { flex: 1, backgroundColor: colors.background, justifyContent: 'center' },
  box: { margin: spacing.xl, padding: spacing.xl, gap: spacing.md, backgroundColor: colors.surface, borderRadius: radius.xl, alignItems: 'center', maxWidth: 480, alignSelf: 'center' },
  iconWrap: { width: 64, height: 64, borderRadius: radius.xl, backgroundColor: colors.primarySoft, alignItems: 'center', justifyContent: 'center' },
  textCenter: { textAlign: 'center' },
  code: { fontWeight: '700', color: colors.primary },
  buttons: { alignSelf: 'stretch', gap: spacing.sm, marginTop: spacing.sm },
});

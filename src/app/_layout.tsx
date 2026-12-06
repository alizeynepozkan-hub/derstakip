/**
 * KÖK LAYOUT — uygulamanın giriş noktası.
 * - AuthProvider ile oturum bilgisini tüm sayfalara sağlar.
 * - Stack.Protected ile rol bazlı erişimi yönetir:
 *     oturum yok  -> sadece (auth) sayfaları açılabilir
 *     öğretmen    -> sadece /teacher sayfaları
 *     öğrenci     -> sadece /student sayfaları
 *   Koşul değiştiğinde (giriş/çıkış) erişilemeyen sayfalar otomatik kapanır.
 */
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { colors } from '@/constants/theme';
import { AuthProvider, useAuth } from '@/context/AuthContext';

function RootNavigator() {
  const { user } = useAuth();

  return (
    <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.background } }}>
      <Stack.Screen name="index" />

      <Stack.Protected guard={!user}>
        <Stack.Screen name="(auth)" />
      </Stack.Protected>

      <Stack.Protected guard={user?.role === 'teacher'}>
        <Stack.Screen name="teacher" />
      </Stack.Protected>

      <Stack.Protected guard={user?.role === 'student'}>
        <Stack.Screen name="student" />
      </Stack.Protected>
    </Stack>
  );
}

export default function RootLayout() {
  return (
    <SafeAreaProvider>
      <AuthProvider>
        <StatusBar style="dark" />
        <RootNavigator />
      </AuthProvider>
    </SafeAreaProvider>
  );
}

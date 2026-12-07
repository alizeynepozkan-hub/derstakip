/**
 * KÖK LAYOUT — uygulamanın giriş noktası.
 * - QueryClientProvider: Supabase'ten çekilen verilerin önbelleği ve yenilenmesi (TanStack Query).
 * - AuthProvider: oturum ve kullanıcı profili.
 * - Açılışta: Supabase ayarı yoksa kurulum ekranı, oturum kontrol edilirken yükleniyor ekranı,
 *   profil okunamazsa hata ekranı gösterilir.
 * - Stack.Protected ile rol bazlı erişim:
 *     oturum yok  -> sadece (auth) sayfaları
 *     öğretmen    -> sadece /teacher sayfaları
 *     öğrenci     -> sadece /student sayfaları
 */
import { QueryClient, QueryClientProvider, useQueryClient } from '@tanstack/react-query';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useState } from 'react';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { FullScreenLoader, ProfileErrorScreen, SetupRequiredScreen } from '@/components/common';
import { colors } from '@/constants/theme';
import { AuthProvider, useAuth } from '@/context/AuthContext';
import { isSupabaseConfigured } from '@/lib/supabase';

function RootNavigator() {
  const { user, isLoading, profileError, retryProfile, signOut } = useAuth();
  const queryClient = useQueryClient();

  // Çıkış yapılınca önceki kullanıcının önbellekteki verileri silinir.
  useEffect(() => {
    if (!user) queryClient.clear();
  }, [user, queryClient]);

  if (!isSupabaseConfigured) return <SetupRequiredScreen />;
  if (isLoading) return <FullScreenLoader />;
  if (profileError) return <ProfileErrorScreen message={profileError} onRetry={retryProfile} onSignOut={signOut} />;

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
  const [queryClient] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: { staleTime: 60_000, retry: 1 },
        },
      }),
  );

  return (
    <SafeAreaProvider>
      <QueryClientProvider client={queryClient}>
        <AuthProvider>
          <StatusBar style="dark" />
          <RootNavigator />
        </AuthProvider>
      </QueryClientProvider>
    </SafeAreaProvider>
  );
}

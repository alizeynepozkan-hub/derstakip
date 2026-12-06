/**
 * ÖĞRETMEN ALANI (/teacher/...)
 * Stack: alt sekmeler "(tabs)" grubunda, profil gibi detay sayfaları sekmelerin üzerinde açılır.
 */
import { Stack } from 'expo-router';

import { stackHeaderOptions } from '@/constants/navigation';

export default function TeacherLayout() {
  return (
    <Stack screenOptions={stackHeaderOptions}>
      <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
      <Stack.Screen name="profile" options={{ title: 'Profil' }} />
    </Stack>
  );
}

/**
 * ÖĞRETMEN ALANI (/teacher/...)
 * Stack: alt sekmeler "(tabs)" grubunda; profil, öğrenci detayı ve öğrenci ekleme/düzenleme formu
 * sekmelerin üzerinde açılır.
 */
import { Stack } from 'expo-router';

import { stackHeaderOptions } from '@/constants/navigation';

export default function TeacherLayout() {
  return (
    <Stack screenOptions={stackHeaderOptions}>
      <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
      <Stack.Screen name="profile" options={{ title: 'Profil' }} />
      {/* Başlık, sayfa içinde öğrencinin adıyla güncellenir */}
      <Stack.Screen name="student/[id]" options={{ title: 'Öğrenci' }} />
      <Stack.Screen name="student-form" options={{ title: 'Öğrenci Ekle', presentation: 'modal' }} />
      <Stack.Screen name="homework-form" options={{ title: 'Ödev Ver', presentation: 'modal' }} />
      <Stack.Screen name="exams/[studentId]" options={{ title: 'Denemeler' }} />
      <Stack.Screen name="exam-form" options={{ title: 'Deneme Gir', presentation: 'modal' }} />
      <Stack.Screen name="videos" options={{ title: 'Video Kütüphanem' }} />
      <Stack.Screen name="report/[studentId]" options={{ title: 'Haftalık Rapor' }} />
    </Stack>
  );
}

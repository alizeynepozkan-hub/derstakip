/**
 * ÖĞRETMEN ALT SEKMELERİ
 * Ana Sayfa · Öğrenciler · Program · Ödevler · Raporlar
 */
import { Tabs } from 'expo-router/js-tabs';

import { tabIcon, tabScreenOptions } from '@/constants/navigation';

export default function TeacherTabsLayout() {
  return (
    <Tabs screenOptions={tabScreenOptions}>
      <Tabs.Screen name="index" options={{ title: 'Ana Sayfa', tabBarIcon: tabIcon('home') }} />
      <Tabs.Screen name="students" options={{ title: 'Öğrenciler', tabBarIcon: tabIcon('people') }} />
      <Tabs.Screen name="schedule" options={{ title: 'Program', tabBarIcon: tabIcon('calendar') }} />
      <Tabs.Screen name="homework" options={{ title: 'Ödevler', tabBarIcon: tabIcon('clipboard') }} />
      <Tabs.Screen name="reports" options={{ title: 'Raporlar', tabBarIcon: tabIcon('bar-chart') }} />
    </Tabs>
  );
}

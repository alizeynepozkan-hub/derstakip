/**
 * ÖĞRENCİ ALT SEKMELERİ
 * Ana Sayfa · Program · Ödevler · Denemeler · Raporlar
 */
import { Tabs } from 'expo-router/js-tabs';

import { tabIcon, tabScreenOptions } from '@/constants/navigation';

export default function StudentTabsLayout() {
  return (
    <Tabs screenOptions={tabScreenOptions}>
      <Tabs.Screen name="index" options={{ title: 'Ana Sayfa', tabBarIcon: tabIcon('home') }} />
      <Tabs.Screen name="schedule" options={{ title: 'Program', tabBarIcon: tabIcon('calendar') }} />
      <Tabs.Screen name="homework" options={{ title: 'Ödevler', tabBarIcon: tabIcon('clipboard') }} />
      <Tabs.Screen name="exams" options={{ title: 'Denemeler', tabBarIcon: tabIcon('stats-chart') }} />
      <Tabs.Screen name="reports" options={{ title: 'Raporlar', tabBarIcon: tabIcon('document-text') }} />
    </Tabs>
  );
}

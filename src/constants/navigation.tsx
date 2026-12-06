/**
 * Sekme çubuğu ve sayfa başlıkları için ortak görünüm ayarları.
 * Öğretmen ve öğrenci sekme düzenleri bu ayarları paylaşır.
 */
import { Ionicons } from '@expo/vector-icons';
import { Platform, type ColorValue } from 'react-native';
import type { TabsScreenOptions } from 'expo-router/js-tabs';

import { colors } from './theme';

export const tabScreenOptions: TabsScreenOptions = {
  headerShown: false,
  tabBarActiveTintColor: colors.primary,
  tabBarInactiveTintColor: colors.textLight,
  tabBarStyle: {
    backgroundColor: colors.surface,
    borderTopColor: colors.border,
    // Web'de güvenli alan boşluğu olmadığı için varsayılan 48px'lik çubukta etiketler kesiliyor.
    // iOS/Android'de yükseklik kütüphane tarafından (güvenli alan dahil) hesaplanır.
    ...Platform.select({ web: { height: 58, paddingBottom: 6 } }),
  },
  tabBarLabelStyle: { fontWeight: '600' },
};

type TabIconProps = { color: ColorValue; size: number; focused: boolean };

/** Sekme ikonu: seçili sekmede dolu, diğerlerinde çizgili (-outline) Ionicons ikonu gösterir. */
function TabIcon({ name, color, size, focused }: TabIconProps & { name: string }) {
  const iconName = (focused ? name : `${name}-outline`) as keyof typeof Ionicons.glyphMap;
  return <Ionicons name={iconName} size={size} color={color as string} />;
}

/** Tabs.Screen için tabBarIcon üretir. Örn: tabBarIcon: tabIcon('home') */
export function tabIcon(name: string) {
  return function TabBarIcon(props: TabIconProps) {
    return <TabIcon name={name} {...props} />;
  };
}

/** Stack sayfalarında (örn. Profil) kullanılan başlık ayarları. */
export const stackHeaderOptions = {
  headerTintColor: colors.primary,
  headerTitleStyle: { color: colors.text, fontWeight: '700' as const },
  headerStyle: { backgroundColor: colors.background },
  headerShadowVisible: false,
  headerBackTitle: 'Geri',
};

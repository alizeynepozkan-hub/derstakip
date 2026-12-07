/**
 * Öğretmen ana sayfasındaki hızlı işlem butonları (öğrenci ekle, ödev ver vb.).
 * "Öğrenci Ekle", "Ödev Ver" ve "Deneme Gir" ilgili formu açar; "Rapor Oluştur" Raporlar sekmesine gider.
 */
import { Ionicons } from '@expo/vector-icons';
import { Href, useRouter } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { colors, radius, spacing } from '@/constants/theme';

interface Action {
  label: string;
  icon: keyof typeof Ionicons.glyphMap;
  href: Href;
  tint: string;
  tintSoft: string;
}

const ACTIONS: Action[] = [
  { label: 'Öğrenci\nEkle', icon: 'person-add-outline', href: '/teacher/student-form', tint: colors.primary, tintSoft: colors.primarySoft },
  { label: 'Ödev\nVer', icon: 'create-outline', href: '/teacher/homework-form', tint: colors.success, tintSoft: colors.successSoft },
  { label: 'Deneme\nGir', icon: 'stats-chart-outline', href: '/teacher/exam-form', tint: colors.warning, tintSoft: colors.warningSoft },
  { label: 'Rapor\nOluştur', icon: 'document-text-outline', href: '/teacher/reports', tint: colors.info, tintSoft: colors.infoSoft },
];

export function QuickActions() {
  const router = useRouter();
  return (
    <View style={styles.row}>
      {ACTIONS.map((a) => (
        <Pressable key={a.label} style={({ pressed }) => [styles.item, pressed && styles.pressed]} onPress={() => router.navigate(a.href)}>
          <View style={[styles.iconWrap, { backgroundColor: a.tintSoft }]}>
            <Ionicons name={a.icon} size={22} color={a.tint} />
          </View>
          <Text style={styles.label}>{a.label}</Text>
        </Pressable>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', justifyContent: 'space-between' },
  item: { alignItems: 'center', gap: spacing.xs + 2, flex: 1 },
  pressed: { opacity: 0.7 },
  iconWrap: { width: 54, height: 54, borderRadius: radius.lg, alignItems: 'center', justifyContent: 'center' },
  label: { fontSize: 12, fontWeight: '500', color: colors.text, textAlign: 'center', lineHeight: 15 },
});

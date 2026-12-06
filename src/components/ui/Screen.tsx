/**
 * Her sayfanın dış kabı: güvenli alan (çentik/durum çubuğu) boşluklarını ve
 * kaydırılabilir içeriği yönetir. Sayfalar içeriklerini bunun içine yazar.
 */
import { ReactNode } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView, Edge } from 'react-native-safe-area-context';

import { colors, spacing } from '@/constants/theme';

interface ScreenProps {
  children: ReactNode;
  /** false ise içerik kaydırılmaz (örn. ortalanmış formlar için). */
  scroll?: boolean;
  /** Sekmeli sayfalarda alt kenarı sekme çubuğu yönetir, bu yüzden varsayılan sadece üst. */
  edges?: Edge[];
}

export function Screen({ children, scroll = true, edges = ['top'] }: ScreenProps) {
  return (
    <SafeAreaView style={styles.safe} edges={edges}>
      {scroll ? (
        <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
          {children}
        </ScrollView>
      ) : (
        <View style={[styles.content, styles.flex]}>{children}</View>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  flex: { flex: 1 },
  content: { padding: spacing.lg, paddingBottom: spacing.xxl, gap: spacing.lg },
});

/**
 * Her sayfanın dış kabı: güvenli alan (çentik/durum çubuğu) boşluklarını ve
 * kaydırılabilir içeriği yönetir. Sayfalar içeriklerini bunun içine yazar.
 */
import { ReactNode } from 'react';
import { RefreshControl, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView, Edge } from 'react-native-safe-area-context';

import { colors, spacing } from '@/constants/theme';

interface ScreenProps {
  children: ReactNode;
  /** false ise içerik kaydırılmaz (örn. ortalanmış formlar için). */
  scroll?: boolean;
  /** Sekmeli sayfalarda alt kenarı sekme çubuğu yönetir, bu yüzden varsayılan sadece üst. */
  edges?: Edge[];
  /** Verilirse aşağı çekerek yenileme (pull-to-refresh) etkinleşir. */
  onRefresh?: () => void;
  refreshing?: boolean;
}

export function Screen({ children, scroll = true, edges = ['top'], onRefresh, refreshing = false }: ScreenProps) {
  return (
    <SafeAreaView style={styles.safe} edges={edges}>
      {scroll ? (
        <ScrollView
          contentContainerStyle={styles.content}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          refreshControl={onRefresh ? <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.primary} colors={[colors.primary]} /> : undefined}
        >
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

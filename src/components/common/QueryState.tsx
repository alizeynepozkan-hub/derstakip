/**
 * Veri yüklenirken gösterilen yükleme göstergesi ve hata durumunda "Tekrar dene" kartı.
 * Panolar gibi veri çeken ekranlar, veri hazır olana kadar bunu gösterir.
 */
import { Ionicons } from '@expo/vector-icons';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';

import { Button, Card } from '@/components/ui';
import { colors, spacing, typography } from '@/constants/theme';
import { toTurkishMessage } from '@/services/errors';

interface QueryStateProps {
  isLoading: boolean;
  error: unknown;
  onRetry: () => void;
}

export function QueryState({ isLoading, error, onRetry }: QueryStateProps) {
  if (isLoading) {
    return (
      <View style={styles.loading}>
        <ActivityIndicator color={colors.primary} />
        <Text style={typography.caption}>Yükleniyor…</Text>
      </View>
    );
  }
  if (error) {
    return (
      <Card style={styles.error}>
        <Ionicons name="cloud-offline-outline" size={28} color={colors.danger} />
        <Text style={[typography.subheading, styles.center]}>Veriler yüklenemedi</Text>
        <Text style={[typography.caption, styles.center]}>{toTurkishMessage(error)}</Text>
        <Button title="Tekrar dene" variant="secondary" onPress={onRetry} style={styles.button} />
      </Card>
    );
  }
  return null;
}

const styles = StyleSheet.create({
  loading: { alignItems: 'center', gap: spacing.sm, paddingVertical: spacing.xxl * 2 },
  error: { alignItems: 'center', gap: spacing.sm },
  center: { textAlign: 'center' },
  button: { alignSelf: 'stretch', marginTop: spacing.sm },
});

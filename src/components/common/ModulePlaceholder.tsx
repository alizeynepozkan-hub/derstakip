/**
 * Henüz geliştirilmemiş modül sayfaları için ortak iskelet.
 * Sekme yapısı şimdiden çalışsın diye kullanılır; ilgili aşamada gerçek ekranla değiştirilecek.
 */
import { Ionicons } from '@expo/vector-icons';
import { Text } from 'react-native';

import { Card, EmptyState, Screen } from '@/components/ui';
import { typography } from '@/constants/theme';

interface ModulePlaceholderProps {
  title: string;
  icon: keyof typeof Ionicons.glyphMap;
  description: string;
}

export function ModulePlaceholder({ title, icon, description }: ModulePlaceholderProps) {
  return (
    <Screen>
      <Text style={typography.title}>{title}</Text>
      <Card>
        <EmptyState icon={icon} title="Bu modül yakında" description={description} />
      </Card>
    </Screen>
  );
}

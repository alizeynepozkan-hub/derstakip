/**
 * Programın tek satırı: renkli şerit + ikon, saat aralığı, başlık ("Matematik Kareköklü İfadeler"),
 * alt satır ("Çarpma ve bölme · 30 Soru · Özel ders ödevi"). Öğrenci görünümünde "yaptım" kutusu.
 */
import { Ionicons } from '@expo/vector-icons';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { PLAN_KINDS } from '@/constants/plan';
import { colors, radius, spacing } from '@/constants/theme';
import type { PlanItem } from '@/types';
import { formatMinutes, planItemColor, planItemDuration, planItemSubtitle, planItemTitle, planSubject } from '@/utils/plan';

interface PlanItemRowProps {
  item: PlanItem;
  onPress?: () => void;
  /** Verilirse işaretlenebilir bloklarda "yaptım" kutusu gösterilir. */
  onToggleDone?: () => void;
  /** Öğretmen görünümünde öğrencinin işaretini sadece göstermek için. */
  showDoneState?: boolean;
  toggling?: boolean;
}

export function PlanItemRow({ item, onPress, onToggleDone, showDoneState, toggling }: PlanItemRowProps) {
  const meta = PLAN_KINDS[item.kind];
  const color = planItemColor(item);
  const subject = planSubject(item);
  const subtitle = planItemSubtitle(item);
  const duration = planItemDuration(item);
  const done = !!item.doneAt;
  const passive = !meta.checkable; // okul, dinlenme, yemek

  return (
    <Pressable
      accessibilityRole={onPress ? 'button' : undefined}
      disabled={!onPress}
      onPress={onPress}
      style={({ pressed }) => [styles.row, passive && styles.passiveRow, pressed && styles.pressed]}
    >
      <View style={[styles.stripe, { backgroundColor: color }]} />
      <View style={styles.time}>
        <Text style={styles.timeText}>{item.startTime}</Text>
        {item.endTime && <Text style={styles.timeEnd}>{item.endTime}</Text>}
      </View>
      <View style={[styles.icon, { backgroundColor: color }]}>
        {subject && meta.hasSubject ? <Text style={styles.emoji}>{subject.emoji}</Text> : <Ionicons name={meta.icon} size={16} color={colors.white} />}
      </View>
      <View style={styles.body}>
        <Text style={[styles.title, done && styles.doneText]} numberOfLines={2}>
          {planItemTitle(item)}
        </Text>
        {!!subtitle && (
          <Text style={styles.subtitle} numberOfLines={2}>
            {subtitle}
          </Text>
        )}
        <Text style={styles.meta}>
          {meta.label}
          {item.examType && subject ? ` · ${item.examType}` : ''}
          {duration > 0 ? ` · ${formatMinutes(duration)}` : ''}
        </Text>
      </View>
      {onToggleDone && meta.checkable ? (
        <Pressable
          accessibilityRole="checkbox"
          accessibilityState={{ checked: done, busy: toggling }}
          accessibilityLabel={`${planItemTitle(item)} yapıldı`}
          hitSlop={10}
          disabled={toggling}
          onPress={onToggleDone}
          style={[styles.check, done && styles.checkOn]}
        >
          {done && <Ionicons name="checkmark" size={18} color={colors.white} />}
        </Pressable>
      ) : showDoneState && meta.checkable ? (
        <Ionicons
          name={done ? 'checkmark-circle' : 'ellipse-outline'}
          size={22}
          color={done ? colors.success : colors.border}
          accessibilityLabel={done ? 'Öğrenci yaptı' : 'Henüz yapılmadı'}
        />
      ) : onPress ? (
        <Ionicons name="create-outline" size={18} color={colors.textLight} />
      ) : null}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, paddingVertical: spacing.md, paddingRight: spacing.xs },
  passiveRow: { opacity: 0.85 },
  pressed: { opacity: 0.6 },
  stripe: { width: 4, alignSelf: 'stretch', borderRadius: radius.full },
  time: { width: 44, alignItems: 'flex-start' },
  timeText: { fontSize: 14, fontWeight: '700', color: colors.text, fontVariant: ['tabular-nums'] },
  timeEnd: { fontSize: 12, color: colors.textMuted, fontVariant: ['tabular-nums'] },
  icon: { width: 32, height: 32, borderRadius: radius.full, alignItems: 'center', justifyContent: 'center' },
  emoji: { fontSize: 16 },
  body: { flex: 1, gap: 2 },
  title: { fontSize: 15, fontWeight: '600', color: colors.text },
  doneText: { color: colors.textMuted, textDecorationLine: 'line-through' },
  subtitle: { fontSize: 13, color: colors.text },
  meta: { fontSize: 12, color: colors.textMuted },
  check: {
    width: 28,
    height: 28,
    borderRadius: radius.sm,
    borderWidth: 2,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkOn: { backgroundColor: colors.success, borderColor: colors.success },
});

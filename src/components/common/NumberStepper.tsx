/**
 * Sayı ayarlayıcı: ortada elle yazılabilen sayı, iki yanda -5 / -1 / +1 / +5 butonları.
 * Değer her zaman 0 ile max arasında tutulur (örn. çözülen soru sayısı).
 */
import { useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';

import { colors, radius, spacing } from '@/constants/theme';

interface NumberStepperProps {
  value: number;
  max: number;
  onChange: (value: number) => void;
  /** Sayının altındaki açıklama, örn. "/ 40 soru". */
  suffix?: string;
}

const clamp = (n: number, max: number) => Math.max(0, Math.min(max, n));

export function NumberStepper({ value, max, onChange, suffix }: NumberStepperProps) {
  // Kullanıcı yazarken alan geçici olarak boş kalabilsin diye metin ayrı tutulur.
  // Dışarıdan gelen değer değişince (örn. +5) metin, render sırasında eşitlenir (efekt gerekmez).
  const [text, setText] = useState(String(value));
  const [syncedValue, setSyncedValue] = useState(value);
  if (syncedValue !== value) {
    setSyncedValue(value);
    setText(String(value));
  }

  const step = (delta: number) => onChange(clamp(value + delta, max));

  const button = (delta: number) => {
    const disabled = delta < 0 ? value <= 0 : value >= max;
    return (
      <Pressable
        key={delta}
        accessibilityRole="button"
        accessibilityLabel={`${delta > 0 ? '+' : ''}${delta}`}
        disabled={disabled}
        onPress={() => step(delta)}
        style={({ pressed }) => [styles.button, pressed && styles.pressed, disabled && styles.disabled]}
      >
        <Text style={styles.buttonText}>
          {delta > 0 ? '+' : '−'}
          {Math.abs(delta)}
        </Text>
      </Pressable>
    );
  };

  return (
    <View style={styles.row}>
      <View style={styles.side}>{[-5, -1].map(button)}</View>
      <View style={styles.center}>
        <TextInput
          value={text}
          onChangeText={(t) => {
            const digits = t.replace(/[^0-9]/g, '');
            setText(digits);
            if (digits) onChange(clamp(Number(digits), max));
          }}
          onBlur={() => setText(String(value))}
          keyboardType="number-pad"
          selectTextOnFocus
          style={styles.input}
          accessibilityLabel="Sayı"
        />
        {suffix && <Text style={styles.suffix}>{suffix}</Text>}
      </View>
      <View style={styles.side}>{[1, 5].map(button)}</View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  side: { flexDirection: 'row', gap: spacing.xs + 2 },
  button: {
    width: 46,
    height: 46,
    borderRadius: radius.md,
    backgroundColor: colors.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pressed: { opacity: 0.7 },
  disabled: { opacity: 0.35 },
  buttonText: { fontSize: 16, fontWeight: '700', color: colors.primary },
  center: { flex: 1, alignItems: 'center' },
  input: { fontSize: 32, fontWeight: '700', color: colors.text, textAlign: 'center', minWidth: 64, paddingVertical: 0 },
  suffix: { fontSize: 13, color: colors.textMuted },
});

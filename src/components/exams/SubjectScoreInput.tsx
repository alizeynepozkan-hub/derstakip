/**
 * Deneme formunda tek dersin satırı: ders adı (soru sayısı), Doğru ve Yanlış girişi,
 * otomatik hesaplanan Boş ve Net. Doğru + yanlış soru sayısını aşarsa satır kırmızı uyarı gösterir.
 */
import { StyleSheet, Text, TextInput, View } from 'react-native';

import type { ExamSubject, ExamType } from '@/constants/exams';
import { colors, radius, spacing } from '@/constants/theme';
import { calcNet } from '@/utils/exams';
import { formatNet } from '@/utils/format';

export interface ScoreText {
  correct: string;
  wrong: string;
}

interface SubjectScoreInputProps {
  type: ExamType;
  subject: ExamSubject;
  value: ScoreText;
  onChange: (value: ScoreText) => void;
}

const toNumber = (s: string) => (s === '' ? 0 : Number(s));

export function scoreError(subject: ExamSubject, value: ScoreText): string | null {
  const total = toNumber(value.correct) + toNumber(value.wrong);
  return total > subject.questionCount ? `Doğru + yanlış en fazla ${subject.questionCount} olabilir.` : null;
}

export function SubjectScoreInput({ type, subject, value, onChange }: SubjectScoreInputProps) {
  const correct = toNumber(value.correct);
  const wrong = toNumber(value.wrong);
  const error = scoreError(subject, value);
  const blank = Math.max(0, subject.questionCount - correct - wrong);

  const input = (field: keyof ScoreText, label: string) => (
    <TextInput
      value={value[field]}
      onChangeText={(t) => onChange({ ...value, [field]: t.replace(/[^0-9]/g, '').slice(0, 3) })}
      keyboardType="number-pad"
      placeholder="0"
      placeholderTextColor={colors.textLight}
      selectTextOnFocus
      accessibilityLabel={`${subject.name} ${label}`}
      style={[styles.input, field === 'correct' ? styles.correctInput : styles.wrongInput, !!error && styles.inputError]}
    />
  );

  return (
    <View style={styles.wrapper}>
      <View style={styles.row}>
        <View style={styles.nameBox}>
          <Text style={styles.name} numberOfLines={2}>
            {subject.name}
          </Text>
          <Text style={styles.count}>{subject.questionCount} soru</Text>
        </View>
        {input('correct', 'doğru')}
        {input('wrong', 'yanlış')}
        <Text style={styles.blank}>{error ? '—' : blank}</Text>
        <Text style={[styles.net, error && styles.netError]}>{error ? '—' : formatNet(Math.round(calcNet(type, correct, wrong) * 100) / 100)}</Text>
      </View>
      {error && <Text style={styles.error}>{error}</Text>}
    </View>
  );
}

/** Satırların üstündeki sütun başlıkları (D / Y / B / Net). */
export function SubjectScoreHeader() {
  return (
    <View style={styles.row}>
      <Text style={[styles.headerText, styles.nameBox]}>Ders</Text>
      <Text style={[styles.headerText, styles.headerInput, { color: colors.success }]}>Doğru</Text>
      <Text style={[styles.headerText, styles.headerInput, { color: colors.danger }]}>Yanlış</Text>
      <Text style={[styles.headerText, styles.blank]}>Boş</Text>
      <Text style={[styles.headerText, styles.net]}>Net</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: { gap: 4 },
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  nameBox: { flex: 1 },
  name: { fontSize: 14, fontWeight: '600', color: colors.text },
  count: { fontSize: 12, color: colors.textMuted },
  input: {
    width: 52,
    height: 42,
    borderRadius: radius.sm,
    borderWidth: 1,
    textAlign: 'center',
    fontSize: 16,
    fontWeight: '600',
    color: colors.text,
    backgroundColor: colors.surface,
  },
  correctInput: { borderColor: colors.success },
  wrongInput: { borderColor: colors.danger },
  inputError: { borderColor: colors.danger, borderWidth: 2, backgroundColor: colors.dangerSoft },
  blank: { width: 34, textAlign: 'center', fontSize: 14, color: colors.textMuted },
  net: { width: 48, textAlign: 'right', fontSize: 15, fontWeight: '700', color: colors.primary },
  netError: { color: colors.danger },
  error: { fontSize: 12, color: colors.danger },
  headerText: { fontSize: 11, fontWeight: '700', color: colors.textMuted },
  headerInput: { width: 52, textAlign: 'center' },
});

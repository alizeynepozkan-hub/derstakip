/**
 * Bir denemenin ders bazında sonuç tablosu: Doğru / Yanlış / Boş / Net, test toplamları ve genel toplam.
 * Sadece denemede girilen testler gösterilir.
 */
import { StyleSheet, Text, View } from 'react-native';

import { EXAMS } from '@/constants/exams';
import { colors, spacing } from '@/constants/theme';
import type { Exam, SubjectResult } from '@/types';
import { sumNets } from '@/utils/exams';
import { formatNet } from '@/utils/format';

function Row({ label, r, bold }: { label: string; r: Pick<SubjectResult, 'correct' | 'wrong' | 'blank' | 'net'>; bold?: boolean }) {
  const text = [styles.cell, bold && styles.bold];
  return (
    <View style={[styles.row, bold && styles.totalRow]}>
      <Text style={[styles.name, bold && styles.bold]} numberOfLines={2}>
        {label}
      </Text>
      <Text style={[text, styles.correct]}>{r.correct}</Text>
      <Text style={[text, styles.wrong]}>{r.wrong}</Text>
      <Text style={text}>{r.blank}</Text>
      <Text style={[text, styles.net]}>{formatNet(r.net)}</Text>
    </View>
  );
}

const sum = (list: SubjectResult[]) => ({
  correct: list.reduce((s, r) => s + r.correct, 0),
  wrong: list.reduce((s, r) => s + r.wrong, 0),
  blank: list.reduce((s, r) => s + r.blank, 0),
  net: sumNets(list),
});

export function ExamBreakdown({ exam }: { exam: Exam }) {
  const def = EXAMS[exam.type];
  const byKey = new Map(exam.results.map((r) => [r.subjectKey, r]));

  return (
    <View>
      <View style={[styles.row, styles.headerRow]}>
        <Text style={[styles.name, styles.headerText]}>Ders</Text>
        <Text style={[styles.cell, styles.headerText]}>D</Text>
        <Text style={[styles.cell, styles.headerText]}>Y</Text>
        <Text style={[styles.cell, styles.headerText]}>B</Text>
        <Text style={[styles.cell, styles.headerText, styles.net]}>Net</Text>
      </View>
      {def.sections.map((section) => {
        const results = section.subjects.map((s) => byKey.get(s.key)).filter((r): r is SubjectResult => !!r);
        if (results.length === 0) return null;
        return (
          <View key={section.key} style={styles.section}>
            {section.subjects.length > 1 && <Text style={styles.sectionName}>{section.name}</Text>}
            {section.subjects.map((s) => {
              const r = byKey.get(s.key);
              return r ? <Row key={s.key} label={`${s.name} (${s.questionCount})`} r={r} /> : null;
            })}
            {section.subjects.length > 1 && <Row label={`${section.name} toplam`} r={sum(results)} bold />}
          </View>
        );
      })}
      <View style={styles.grandTotal}>
        <Row label="TOPLAM" r={sum(exam.results)} bold />
      </View>
      <Text style={styles.note}>
        {def.wrongPerCorrect} yanlış 1 doğruyu götürür · Net = Doğru − Yanlış ÷ {def.wrongPerCorrect}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', paddingVertical: 6, gap: spacing.xs },
  headerRow: { borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.border },
  headerText: { fontSize: 12, fontWeight: '700', color: colors.textMuted },
  totalRow: { backgroundColor: colors.background },
  name: { flex: 1, fontSize: 14, color: colors.text },
  cell: { width: 34, textAlign: 'center', fontSize: 14, color: colors.textMuted },
  correct: { color: colors.success },
  wrong: { color: colors.danger },
  net: { width: 52, textAlign: 'right', color: colors.text, fontWeight: '700' },
  bold: { fontWeight: '700', color: colors.text },
  section: { borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.border, paddingVertical: spacing.xs },
  sectionName: { fontSize: 12, fontWeight: '700', color: colors.primary, marginTop: spacing.xs },
  grandTotal: { marginTop: spacing.xs },
  note: { fontSize: 12, color: colors.textLight, marginTop: spacing.sm },
});

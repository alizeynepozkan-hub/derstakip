/**
 * Deneme gelişimi ekranının içeriği (öğretmen ve öğrenci ortak kullanır):
 * 1) Sınav türü (LGS / TYT / AYT) — farklı türlerin netleri karıştırılmaz.
 * 2) Ders / test seçimi — "Toplam", testler (örn. TYT Fen Bilimleri) veya tek ders (örn. Türkçe).
 * 3) Seçilen dersin net gelişim grafiği.
 * 4) Ders ders gelişim özeti (dokununca grafik o derse geçer).
 * 5) Deneme listesi (yeniden eskiye); dokununca ayrıntı veya düzenleme açılır.
 */
import { Ionicons } from '@expo/vector-icons';
import { Fragment, useMemo, useState, type ReactNode } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Divider, FilterTabs } from '@/components/common';
import { Card, SectionHeader } from '@/components/ui';
import { EXAMS, EXAM_TYPES, type ExamType } from '@/constants/exams';
import { colors, spacing, typography } from '@/constants/theme';
import type { Exam } from '@/types';
import { metricNet, progressMetrics } from '@/utils/exams';
import { formatNet, formatShortDate } from '@/utils/format';

import { ExamProgressChart, type ChartPoint } from './ExamProgressChart';
import { SubjectProgressList } from './SubjectProgressList';

interface ExamProgressViewProps {
  exams: Exam[]; // Eskiden yeniye, tüm türler
  onExamPress: (exam: Exam) => void;
  /** Deneme listesi başlığının sağındaki eylem (öğretmende "+ Deneme Ekle"). */
  listAction?: { label: string; onPress: () => void };
  /** Liste satırında sağda gösterilecek ikon (öğretmen: düzenle, öğrenci: detay). */
  rowIcon?: keyof typeof Ionicons.glyphMap;
  footer?: ReactNode;
}

/** Denemede sadece bazı testler girildiyse hangileri olduğunu yazar (örn. "Matematik, Fen Bilimleri"). */
function includedSections(exam: Exam): string | null {
  const def = EXAMS[exam.type];
  const keys = new Set(exam.results.map((r) => r.subjectKey));
  const included = def.sections.filter((s) => s.subjects.some((x) => keys.has(x.key)));
  if (included.length === def.sections.length) return null;
  return included.map((s) => (s.key === 'tde_sb1' ? 'TDE-Sosyal-1' : s.name)).join(', ');
}

export function ExamProgressView({ exams, onExamPress, listAction, rowIcon = 'chevron-forward', footer }: ExamProgressViewProps) {
  const typesPresent = EXAM_TYPES.filter((t) => exams.some((e) => e.type === t));
  const latestType = exams.length ? exams[exams.length - 1].type : 'TYT';
  const [chosenType, setChosenType] = useState<ExamType | null>(null);
  const type = chosenType && typesPresent.includes(chosenType) ? chosenType : latestType;
  const [metricKey, setMetricKey] = useState('total');

  const typeExams = useMemo(() => exams.filter((e) => e.type === type), [exams, type]);
  const metrics = useMemo(() => progressMetrics(type), [type]);
  const metric = metrics.find((m) => m.key === metricKey) ?? metrics[0];

  const points: ChartPoint[] = typeExams
    .map((e) => ({ id: e.id, name: e.name, date: e.date, value: metricNet(e, metric) }))
    .filter((p): p is ChartPoint => p.value != null);

  const changeType = (t: ExamType) => {
    setChosenType(t);
    setMetricKey('total');
  };

  return (
    <>
      {typesPresent.length > 1 && (
        <FilterTabs<ExamType>
          value={type}
          onChange={changeType}
          tabs={typesPresent.map((t) => ({ key: t, label: t, count: exams.filter((e) => e.type === t).length }))}
        />
      )}

      <View style={styles.metricBlock}>
        <Text style={typography.label}>{EXAMS[type].name} · Ders seç</Text>
        <FilterTabs value={metric.key} onChange={setMetricKey} tabs={metrics.map((m) => ({ key: m.key, label: m.label }))} />
      </View>

      {points.length > 0 ? (
        <ExamProgressChart title={metric.label} points={points} maxNet={metric.maxNet} />
      ) : (
        <Card>
          <Text style={typography.caption}>{metric.label} için henüz sonuç girilmemiş.</Text>
        </Card>
      )}

      <SectionHeader title="Ders Ders Gelişim" />
      <Card>
        <SubjectProgressList
          exams={typeExams}
          metrics={metrics.filter((m) => m.key.startsWith('subject:'))}
          selectedKey={metric.key}
          onSelect={setMetricKey}
        />
      </Card>

      <SectionHeader title={`${type} Denemeleri`} actionLabel={listAction?.label} onActionPress={listAction?.onPress} />
      <Card>
        {[...typeExams].reverse().map((exam, i) => {
          const partial = includedSections(exam);
          return (
            <Fragment key={exam.id}>
              {i > 0 && <Divider />}
              <Pressable
                accessibilityRole="button"
                onPress={() => onExamPress(exam)}
                style={({ pressed }) => [styles.examRow, pressed && styles.pressed]}
              >
                <View style={styles.flex}>
                  <Text style={styles.examName} numberOfLines={1}>
                    {exam.name}
                  </Text>
                  <Text style={styles.examMeta} numberOfLines={1}>
                    {formatShortDate(exam.date)}
                    {partial ? ` · ${partial}` : ''}
                  </Text>
                </View>
                <Text style={styles.examNet}>{formatNet(exam.totalNet)}</Text>
                <Ionicons name={rowIcon} size={18} color={colors.textLight} />
              </Pressable>
            </Fragment>
          );
        })}
      </Card>
      {footer}
    </>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1, gap: 2 },
  metricBlock: { gap: spacing.sm },
  examRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, paddingVertical: spacing.sm },
  pressed: { opacity: 0.6 },
  examName: { fontSize: 15, fontWeight: '600', color: colors.text },
  examMeta: { fontSize: 13, color: colors.textMuted },
  examNet: { fontSize: 16, fontWeight: '700', color: colors.primary },
});

/**
 * Program bloğu ekleme / düzenleme penceresi.
 * 1) Tür: Ders çalışma, Tekrar, Deneme, Özel ders, Kitap, Okul, Dinlenme, Yemek, Diğer
 * 2) Saat: başlangıç ve bitiş ("1530" yazmak yeterli) + hızlı süre seçimi (30 dk, 1 saat...)
 * 3) Derslerde: sınav (LGS / TYT / AYT) → ders → konu (veriliş sırasıyla, TYT'de çıkmış soru sayısıyla) → alt konu
 * 4) Soru sayısı, açıklama
 * Her açılışta yeniden oluşturulur (key ile), bu yüzden durum açılışta bloktan okunur.
 */
import { Ionicons } from '@expo/vector-icons';
import { useState } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { FormMessage } from '@/components/auth';
import { FilterTabs } from '@/components/common';
import { Button, Card, TextField } from '@/components/ui';
import { DURATION_OPTIONS, PLAN_KIND_ORDER, PLAN_KINDS, QUESTION_COUNT_OPTIONS } from '@/constants/plan';
import { colors, radius, spacing, typography } from '@/constants/theme';
import { CURRICULUM, findCurriculumSubject } from '@/constants/topics';
import type { PlanItemInput } from '@/services/plans';
import type { ExamType, PlanItem, PlanKind } from '@/types';
import { findOverlap, formatMinutes, formatTimeRange, minutesToTime, normalizeTime, planItemTitle, suggestEnd, timeToMinutes } from '@/utils/plan';

interface PlanItemEditorProps {
  /** Düzenlenen blok; yeni blokta undefined. */
  item?: PlanItem;
  dateLabel: string;
  /** Aynı günün diğer blokları (çakışma kontrolü için). */
  dayItems: PlanItem[];
  defaultExam: ExamType;
  defaultStart: string;
  saving: boolean;
  deleting?: boolean;
  error: string | null;
  onClose: () => void;
  onSave: (input: PlanItemInput) => void;
  onDelete?: () => void;
}

const EXAM_TABS: { key: ExamType; label: string }[] = [
  { key: 'LGS', label: 'LGS' },
  { key: 'TYT', label: 'TYT' },
  { key: 'AYT', label: 'AYT' },
];

export function PlanItemEditor({ item, dateLabel, dayItems, defaultExam, defaultStart, saving, deleting, error, onClose, onSave, onDelete }: PlanItemEditorProps) {
  const [kind, setKind] = useState<PlanKind>(item?.kind ?? 'study');
  const [start, setStart] = useState(item?.startTime ?? defaultStart);
  const [end, setEnd] = useState(item ? (item.endTime ?? '') : suggestEnd(defaultStart, dayItems));
  const [exam, setExam] = useState<ExamType>(item?.examType ?? defaultExam);
  const [subjectKey, setSubjectKey] = useState<string | null>(item?.subjectKey ?? null);
  const [topic, setTopic] = useState(item?.topic ?? '');
  const [subtopic, setSubtopic] = useState(item?.subtopic ?? '');
  const [questions, setQuestions] = useState(item?.questionCount ? String(item.questionCount) : '');
  const [title, setTitle] = useState(item?.title ?? '');
  const [detail, setDetail] = useState(item?.detail ?? '');
  const [formError, setFormError] = useState<string | null>(null);

  const meta = PLAN_KINDS[kind];
  const subjects = CURRICULUM[exam];
  const subject = findCurriculumSubject(exam, subjectKey);
  const catalogTopic = subject?.topics.find((t) => t.name === topic);

  const startNorm = normalizeTime(start);
  const endNorm = end.trim() ? normalizeTime(end) : null;
  const duration = startNorm && endNorm ? timeToMinutes(endNorm) - timeToMinutes(startNorm) : 0;

  const chooseExam = (next: ExamType) => {
    setExam(next);
    // Aynı anahtarlı ders diğer sınavda da varsa (ör. matematik) ders seçili kalır, konu sıfırlanır.
    if (!CURRICULUM[next].some((s) => s.key === subjectKey)) setSubjectKey(null);
    setTopic('');
    setSubtopic('');
  };
  const chooseSubject = (key: string) => {
    setSubjectKey(key === subjectKey ? null : key);
    setTopic('');
    setSubtopic('');
  };
  const chooseTopic = (name: string) => {
    setTopic(name === topic ? '' : name);
    setSubtopic('');
  };
  const setDuration = (minutes: number) => {
    if (startNorm) setEnd(minutesToTime(timeToMinutes(startNorm) + minutes));
  };

  const submit = () => {
    setFormError(null);
    if (!startNorm) return setFormError('Başlangıç saatini 15:30 gibi yaz.');
    if (end.trim() && !endNorm) return setFormError('Bitiş saatini 16:30 gibi yaz ya da boş bırak.');
    if (endNorm && timeToMinutes(endNorm) <= timeToMinutes(startNorm)) return setFormError('Bitiş saati başlangıçtan sonra olmalı.');
    if (kind === 'study' && !subjectKey) return setFormError('Ders çalışma bloğu için bir ders seç.');
    const count = questions.trim() ? Number(questions.trim()) : null;
    if (count !== null && (!Number.isInteger(count) || count < 1 || count > 1000)) return setFormError('Soru sayısı 1 ile 1000 arasında olmalı.');
    const clash = findOverlap({ startTime: startNorm, endTime: endNorm }, dayItems, item?.id);
    if (clash) return setFormError(`Bu saat "${planItemTitle(clash)}" (${formatTimeRange(clash)}) bloğuyla çakışıyor.`);

    const withSubject = meta.hasSubject && !!subjectKey;
    onSave({
      startTime: startNorm,
      endTime: endNorm,
      kind,
      examType: withSubject ? exam : null,
      subjectKey: meta.hasSubject ? subjectKey : null,
      topic: meta.hasSubject ? topic : '',
      subtopic: meta.hasSubject ? subtopic : '',
      questionCount: count,
      title: kind === 'study' ? '' : title,
      detail,
    });
  };

  return (
    <Modal visible animationType="slide" presentationStyle="pageSheet" onRequestClose={onClose}>
      <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>
        <View style={styles.header}>
          <View style={styles.flex}>
            <Text style={typography.heading}>{item ? 'Bloğu düzenle' : 'Yeni blok'}</Text>
            <Text style={typography.caption}>{dateLabel}</Text>
          </View>
          <Pressable accessibilityRole="button" accessibilityLabel="Kapat" hitSlop={10} onPress={onClose}>
            <Ionicons name="close" size={26} color={colors.textMuted} />
          </Pressable>
        </View>

        <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
          {/* Tür */}
          <Card style={styles.section}>
            <Text style={typography.label}>Ne yapılacak?</Text>
            <View style={styles.chips}>
              {PLAN_KIND_ORDER.map((k) => {
                const on = k === kind;
                const m = PLAN_KINDS[k];
                return (
                  <Pressable
                    key={k}
                    accessibilityRole="radio"
                    accessibilityState={{ selected: on }}
                    onPress={() => setKind(k)}
                    style={({ pressed }) => [styles.chip, on && { backgroundColor: m.color, borderColor: m.color }, pressed && styles.pressed]}
                  >
                    <Ionicons name={m.icon} size={15} color={on ? colors.white : m.color} />
                    <Text style={[styles.chipText, on && styles.chipTextOn]}>{m.label}</Text>
                  </Pressable>
                );
              })}
            </View>
          </Card>

          {/* Saat */}
          <Card style={styles.section}>
            <View style={styles.timeRow}>
              <View style={styles.flex}>
                <TextField label="Başlangıç" value={start} onChangeText={setStart} placeholder="15:30" keyboardType="numbers-and-punctuation" maxLength={5} />
              </View>
              <Ionicons name="arrow-forward" size={18} color={colors.textLight} style={styles.timeArrow} />
              <View style={styles.flex}>
                <TextField label="Bitiş" value={end} onChangeText={setEnd} placeholder="Boş: tek saat" keyboardType="numbers-and-punctuation" maxLength={5} />
              </View>
            </View>
            <View style={styles.chips}>
              {DURATION_OPTIONS.map((d) => {
                const on = duration === d;
                return (
                  <Pressable key={d} onPress={() => setDuration(d)} style={({ pressed }) => [styles.smallChip, on && styles.smallChipOn, pressed && styles.pressed]}>
                    <Text style={[styles.smallChipText, on && styles.smallChipTextOn]}>{formatMinutes(d)}</Text>
                  </Pressable>
                );
              })}
            </View>
            {duration > 0 && !DURATION_OPTIONS.includes(duration) && <Text style={typography.caption}>Süre: {formatMinutes(duration)}</Text>}
          </Card>

          {/* Ders ve konu */}
          {meta.hasSubject && (
            <Card style={styles.section}>
              <Text style={typography.label}>{kind === 'study' ? 'Ders' : 'Ders (isteğe bağlı)'}</Text>
              <FilterTabs<ExamType> tabs={EXAM_TABS} value={exam} onChange={chooseExam} />
              <View style={styles.chips}>
                {subjects.map((s) => {
                  const on = s.key === subjectKey;
                  return (
                    <Pressable
                      key={s.key}
                      accessibilityRole="radio"
                      accessibilityState={{ selected: on }}
                      onPress={() => chooseSubject(s.key)}
                      style={({ pressed }) => [styles.chip, on && { backgroundColor: s.color, borderColor: s.color }, pressed && styles.pressed]}
                    >
                      <Text style={styles.emoji}>{s.emoji}</Text>
                      <Text style={[styles.chipText, on && styles.chipTextOn]}>{s.name}</Text>
                    </Pressable>
                  );
                })}
              </View>

              {subject && (
                <>
                  <Text style={[typography.label, styles.topicLabel]}>
                    {subject.name} konuları ({subject.topics.length}) · veriliş sırasıyla
                  </Text>
                  {!!subject.note && <Text style={styles.note}>{subject.note}</Text>}
                  <View style={styles.topicList}>
                    {subject.topics.map((t, i) => {
                      const on = t.name === topic;
                      return (
                        <Pressable
                          key={t.name}
                          accessibilityRole="radio"
                          accessibilityState={{ selected: on }}
                          onPress={() => chooseTopic(t.name)}
                          style={({ pressed }) => [styles.topicRow, on && { borderColor: subject.color, backgroundColor: colors.primarySoft }, pressed && styles.pressed]}
                        >
                          <Text style={[styles.topicIndex, on && { color: subject.color }]}>{i + 1}</Text>
                          <Text style={[styles.topicName, on && styles.topicNameOn]}>{t.name}</Text>
                          {t.freq && (
                            <Text style={styles.freq} accessibilityLabel={`2025'te ${t.freq.last} soru, ortalama ${t.freq.avg}`}>
                              {t.freq.last} soru
                            </Text>
                          )}
                          {!!t.subtopics?.length && <Text style={styles.subCount}>{t.subtopics.length} alt</Text>}
                        </Pressable>
                      );
                    })}
                  </View>
                  {subject.topics.some((t) => t.freq) && <Text style={styles.note}>{'"soru": 2025 TYT\'de o konudan çıkan soru sayısı.'}</Text>}

                  {catalogTopic?.subtopics && (
                    <>
                      <Text style={[typography.label, styles.topicLabel]}>Alt konu (isteğe bağlı)</Text>
                      <View style={styles.chips}>
                        {catalogTopic.subtopics.map((st) => {
                          const on = st === subtopic;
                          return (
                            <Pressable
                              key={st}
                              onPress={() => setSubtopic(on ? '' : st)}
                              style={({ pressed }) => [styles.smallChip, on && { backgroundColor: subject.color, borderColor: subject.color }, pressed && styles.pressed]}
                            >
                              <Text style={[styles.smallChipText, on && styles.smallChipTextOn]}>{st}</Text>
                            </Pressable>
                          );
                        })}
                      </View>
                    </>
                  )}

                  <TextField
                    label="Konu (listede yoksa yaz)"
                    value={topic}
                    onChangeText={(v) => {
                      setTopic(v);
                      setSubtopic('');
                    }}
                    placeholder="Örn: Karışık soru çözümü"
                    maxLength={200}
                  />
                </>
              )}
            </Card>
          )}

          {/* Soru sayısı, başlık, açıklama */}
          <Card style={styles.section}>
            {(meta.hasSubject || kind === 'other') && (
              <>
                <Text style={typography.label}>Soru sayısı (isteğe bağlı)</Text>
                <View style={styles.chips}>
                  {QUESTION_COUNT_OPTIONS.map((n) => {
                    const on = questions === String(n);
                    return (
                      <Pressable key={n} onPress={() => setQuestions(on ? '' : String(n))} style={({ pressed }) => [styles.smallChip, on && styles.smallChipOn, pressed && styles.pressed]}>
                        <Text style={[styles.smallChipText, on && styles.smallChipTextOn]}>{n}</Text>
                      </Pressable>
                    );
                  })}
                </View>
                <TextField label="Başka sayı" value={questions} onChangeText={(v) => setQuestions(v.replace(/\D/g, ''))} keyboardType="number-pad" maxLength={4} placeholder="Örn: 25" />
              </>
            )}
            {kind !== 'study' && (
              <TextField
                label="Başlık (isteğe bağlı)"
                value={title}
                onChangeText={setTitle}
                placeholder={kind === 'reading' ? 'Örn: Kitap Okuma 20 Sayfa' : kind === 'private' ? 'Örn: Ali Öğretmen Özel Ders' : meta.defaultTitle}
                maxLength={120}
              />
            )}
            <TextField
              label="Açıklama (isteğe bağlı)"
              value={detail}
              onChangeText={setDetail}
              placeholder={meta.hasSubject ? 'Örn: Özel ders soru bankası, yanlışları hata defterine yaz' : 'Örn: Telefonsuz dinlen'}
              maxLength={300}
            />
          </Card>

          {(formError || error) && <FormMessage type="error" text={(formError || error)!} />}
          <Button title={item ? 'Kaydet' : 'Programa Ekle'} onPress={submit} loading={saving} disabled={deleting} />
          {onDelete && <Button title="Bloğu Sil" variant="ghost" onPress={onDelete} loading={deleting} disabled={saving} />}
        </ScrollView>
      </SafeAreaView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: spacing.lg, paddingBottom: spacing.sm, gap: spacing.md },
  content: { padding: spacing.lg, gap: spacing.lg, paddingBottom: spacing.xxl },
  section: { gap: spacing.md },
  flex: { flex: 1 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: spacing.md,
    paddingVertical: 7,
    borderRadius: radius.full,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  chipText: { fontSize: 14, fontWeight: '500', color: colors.text },
  chipTextOn: { color: colors.white, fontWeight: '700' },
  emoji: { fontSize: 14 },
  pressed: { opacity: 0.7 },
  smallChip: {
    paddingHorizontal: spacing.md,
    paddingVertical: 5,
    borderRadius: radius.full,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  smallChipOn: { backgroundColor: colors.primary, borderColor: colors.primary },
  smallChipText: { fontSize: 13, color: colors.textMuted, fontWeight: '500' },
  smallChipTextOn: { color: colors.white, fontWeight: '600' },
  timeRow: { flexDirection: 'row', alignItems: 'flex-end', gap: spacing.sm },
  timeArrow: { marginBottom: 15 },
  topicLabel: { marginTop: spacing.xs },
  note: { fontSize: 12, color: colors.textMuted, lineHeight: 17 },
  topicList: { gap: 6 },
  topicRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingHorizontal: spacing.md,
    paddingVertical: 9,
    borderRadius: radius.sm,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  topicIndex: { width: 22, fontSize: 12, fontWeight: '700', color: colors.textLight, fontVariant: ['tabular-nums'] },
  topicName: { flex: 1, fontSize: 14, color: colors.text },
  topicNameOn: { fontWeight: '700' },
  freq: { fontSize: 11, fontWeight: '700', color: colors.warning, backgroundColor: colors.warningSoft, paddingHorizontal: 6, paddingVertical: 2, borderRadius: radius.full, overflow: 'hidden' },
  subCount: { fontSize: 11, color: colors.textLight },
});

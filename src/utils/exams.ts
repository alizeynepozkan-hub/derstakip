/**
 * Deneme hesapları. Asıl net hesabı veri tabanında yapılır; buradaki hesap form doldurulurken
 * anlık gösterim ve gelişim grafiği içindir (aynı formül).
 */
import { EXAMS, examSubjects, type ExamType } from '@/constants/exams';
import type { Exam, SubjectResult } from '@/types';

/** LGS: doğru - yanlış/3, TYT-AYT: doğru - yanlış/4. Boş soru nete etki etmez. */
export function calcNet(type: ExamType, correct: number, wrong: number): number {
  return correct - wrong / EXAMS[type].wrongPerCorrect;
}

export function sumNets(results: Pick<SubjectResult, 'net'>[]): number {
  return results.reduce((sum, r) => sum + r.net, 0);
}

/**
 * Grafikte gösterilebilecek seçimler: "Toplam", birden fazla dersi olan testlerin toplamı
 * (örn. TYT Fen Bilimleri) ve tek tek dersler.
 */
export interface ProgressMetric {
  key: string; // 'total' | 'section:<anahtar>' | 'subject:<anahtar>'
  label: string;
  /** Bu seçimin en yüksek alabileceği net (grafik ölçeği). */
  maxNet: number;
  subjectKeys: string[];
}

export function progressMetrics(type: ExamType): ProgressMetric[] {
  const def = EXAMS[type];
  const all = examSubjects(type);
  const metrics: ProgressMetric[] = [
    { key: 'total', label: 'Toplam', maxNet: all.reduce((s, x) => s + x.questionCount, 0), subjectKeys: all.map((s) => s.key) },
  ];
  for (const section of def.sections) {
    if (section.subjects.length > 1) {
      metrics.push({
        key: `section:${section.key}`,
        label: section.name.length > 22 ? section.name.replace('Türk Dili ve Edebiyatı-Sosyal Bilimler-1', 'TDE-Sosyal-1') : section.name,
        maxNet: section.subjects.reduce((s, x) => s + x.questionCount, 0),
        subjectKeys: section.subjects.map((s) => s.key),
      });
    }
  }
  for (const s of all) {
    metrics.push({ key: `subject:${s.key}`, label: s.shortName, maxNet: s.questionCount, subjectKeys: [s.key] });
  }
  return metrics;
}

/**
 * Bir denemenin seçilen metrikteki neti. Metrikteki derslerin hiçbiri bu denemede girilmemişse null
 * (örn. sadece Matematik girilmiş bir branş denemesinde Türkçe neti yoktur; grafikte atlanır).
 */
export function metricNet(exam: Exam, metric: ProgressMetric): number | null {
  const results = exam.results.filter((r) => metric.subjectKeys.includes(r.subjectKey));
  if (results.length === 0) return null;
  return sumNets(results);
}

/** Metrik toplamı: denemede girilen derslerden kaç soruluk kısmın sonucu var. */
export function metricQuestionCount(exam: Exam, metric: ProgressMetric): number {
  return exam.results.filter((r) => metric.subjectKeys.includes(r.subjectKey)).reduce((sum, r) => sum + r.questionCount, 0);
}

/**
 * Deneme sınavı tanımları: sınav türleri, testler (bölümler), dersler ve soru sayıları.
 * Veri tabanındaki exam_subjects tablosuyla (supabase/migrations/20261208000000_exam_results.sql)
 * birebir aynı olmalıdır; veri tabanı girilen sonuçları bu tabloya göre doğrular.
 *
 * Kaynaklar:
 * - LGS (MEB): 90 soru. Sözel bölüm: Türkçe 20, İnkılap Tarihi 10, Din Kültürü 10, İngilizce 10.
 *   Sayısal bölüm: Matematik 20, Fen Bilimleri 20. 3 yanlış 1 doğruyu götürür.
 * - TYT (ÖSYM): 120 soru. Türkçe 40; Sosyal Bilimler 20 (Tarih 5, Coğrafya 5, Felsefe 5, Din Kültürü 5);
 *   Temel Matematik 40; Fen Bilimleri 20 (Fizik 7, Kimya 7, Biyoloji 6). 4 yanlış 1 doğruyu götürür.
 * - AYT (ÖSYM): 4 test × 40 soru. Türk Dili ve Edebiyatı-Sosyal Bilimler-1 (Edebiyat 24, Tarih-1 10, Coğrafya-1 6);
 *   Sosyal Bilimler-2 (Tarih-2 11, Coğrafya-2 11, Felsefe Grubu 12, Din Kültürü 6); Matematik 40;
 *   Fen Bilimleri (Fizik 14, Kimya 13, Biyoloji 13). 4 yanlış 1 doğruyu götürür. Aday puan türünün testlerini çözer.
 */
import type { ExamType } from '@/types/database';

export type { ExamType };

export interface ExamSubject {
  key: string;
  name: string;
  shortName: string; // Grafik ve dar alanlar için
  questionCount: number;
}

export interface ExamSection {
  key: string;
  name: string;
  subjects: ExamSubject[];
}

export interface ExamDefinition {
  type: ExamType;
  name: string;
  description: string;
  /** Kaç yanlış bir doğruyu götürür. */
  wrongPerCorrect: number;
  sections: ExamSection[];
  /** Hızlı test seçimi (AYT'de puan türleri). Yoksa varsayılan olarak tüm testler seçilir. */
  presets?: { label: string; sections: string[] }[];
}

const subject = (key: string, name: string, questionCount: number, shortName = name): ExamSubject => ({ key, name, shortName, questionCount });

export const EXAMS: Record<ExamType, ExamDefinition> = {
  LGS: {
    type: 'LGS',
    name: 'LGS',
    description: 'Liselere Geçiş Sistemi · 90 soru',
    wrongPerCorrect: 3,
    sections: [
      {
        key: 'sozel',
        name: 'Sözel Bölüm',
        subjects: [
          subject('turkce', 'Türkçe', 20),
          subject('inkilap', 'T.C. İnkılap Tarihi ve Atatürkçülük', 10, 'İnkılap Tarihi'),
          subject('din', 'Din Kültürü ve Ahlak Bilgisi', 10, 'Din Kültürü'),
          subject('ingilizce', 'İngilizce', 10),
        ],
      },
      {
        key: 'sayisal',
        name: 'Sayısal Bölüm',
        subjects: [subject('matematik', 'Matematik', 20), subject('fen', 'Fen Bilimleri', 20)],
      },
    ],
  },
  TYT: {
    type: 'TYT',
    name: 'TYT',
    description: 'Temel Yeterlilik Testi · 120 soru',
    wrongPerCorrect: 4,
    sections: [
      { key: 'turkce', name: 'Türkçe', subjects: [subject('turkce', 'Türkçe', 40)] },
      {
        key: 'sosyal',
        name: 'Sosyal Bilimler',
        subjects: [subject('tarih', 'Tarih', 5), subject('cografya', 'Coğrafya', 5), subject('felsefe', 'Felsefe', 5), subject('din', 'Din Kültürü', 5)],
      },
      { key: 'matematik', name: 'Temel Matematik', subjects: [subject('matematik', 'Temel Matematik', 40, 'Matematik')] },
      {
        key: 'fen',
        name: 'Fen Bilimleri',
        subjects: [subject('fizik', 'Fizik', 7), subject('kimya', 'Kimya', 7), subject('biyoloji', 'Biyoloji', 6)],
      },
    ],
  },
  AYT: {
    type: 'AYT',
    name: 'AYT',
    description: 'Alan Yeterlilik Testleri · 4 test × 40 soru',
    wrongPerCorrect: 4,
    sections: [
      {
        key: 'tde_sb1',
        name: 'Türk Dili ve Edebiyatı-Sosyal Bilimler-1',
        subjects: [subject('edebiyat', 'Türk Dili ve Edebiyatı', 24, 'Edebiyat'), subject('tarih1', 'Tarih-1', 10), subject('cografya1', 'Coğrafya-1', 6)],
      },
      {
        key: 'sb2',
        name: 'Sosyal Bilimler-2',
        subjects: [
          subject('tarih2', 'Tarih-2', 11),
          subject('cografya2', 'Coğrafya-2', 11),
          subject('felsefe', 'Felsefe Grubu', 12),
          subject('din', 'Din Kültürü', 6),
        ],
      },
      { key: 'matematik', name: 'Matematik', subjects: [subject('matematik', 'Matematik', 40)] },
      {
        key: 'fen',
        name: 'Fen Bilimleri',
        subjects: [subject('fizik', 'Fizik', 14), subject('kimya', 'Kimya', 13), subject('biyoloji', 'Biyoloji', 13)],
      },
    ],
    presets: [
      { label: 'Sayısal', sections: ['matematik', 'fen'] },
      { label: 'Eşit Ağırlık', sections: ['matematik', 'tde_sb1'] },
      { label: 'Sözel', sections: ['tde_sb1', 'sb2'] },
    ],
  },
};

export const EXAM_TYPES: ExamType[] = ['LGS', 'TYT', 'AYT'];

/** Sınavın tüm dersleri, sıralı. */
export function examSubjects(type: ExamType): ExamSubject[] {
  return EXAMS[type].sections.flatMap((s) => s.subjects);
}

export function findSubject(type: ExamType, key: string): ExamSubject | undefined {
  return examSubjects(type).find((s) => s.key === key);
}

export function totalQuestions(type: ExamType): number {
  return examSubjects(type).reduce((sum, s) => sum + s.questionCount, 0);
}

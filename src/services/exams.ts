/**
 * Deneme sınavları: ders bazında sonuçlarıyla denemeler, kaydetme (save_exam) ve silme.
 * Net hesabı ve doğrulama veri tabanında yapılır; öğrenci sadece okuyabilir, öğretmen düzenler.
 */
import { examSubjects, findSubject, type ExamType } from '@/constants/exams';
import { supabase } from '@/lib/supabase';
import type { Exam, SubjectResult } from '@/types';

import { unwrap } from './mappers';

const EXAM_SELECT = 'id, name, exam_type, exam_date, total_net, student_id, results:exam_results(subject_key, correct, wrong, net)';

interface ExamRow {
  id: string;
  name: string;
  exam_type: ExamType;
  exam_date: string;
  total_net: number | string;
  student_id: string;
  results: { subject_key: string; correct: number; wrong: number; net: number | string }[] | null;
}

export function toExam(row: ExamRow): Exam {
  const order = examSubjects(row.exam_type).map((s) => s.key);
  const results: SubjectResult[] = (row.results ?? [])
    .map((r) => {
      const questionCount = findSubject(row.exam_type, r.subject_key)?.questionCount ?? r.correct + r.wrong;
      return {
        subjectKey: r.subject_key,
        correct: r.correct,
        wrong: r.wrong,
        blank: Math.max(0, questionCount - r.correct - r.wrong),
        questionCount,
        net: Number(r.net),
      };
    })
    .sort((a, b) => order.indexOf(a.subjectKey) - order.indexOf(b.subjectKey));

  return {
    id: row.id,
    name: row.name,
    type: row.exam_type,
    date: row.exam_date,
    totalNet: Number(row.total_net),
    studentId: row.student_id,
    results,
  };
}

/** Öğrencinin tüm denemeleri, eskiden yeniye (grafik sırası). */
export async function getExams(studentId: string): Promise<Exam[]> {
  const rows = unwrap(
    await supabase
      .from('exams')
      .select(EXAM_SELECT)
      .eq('student_id', studentId)
      .order('exam_date', { ascending: true })
      .order('created_at', { ascending: true }),
  ) as unknown as ExamRow[];
  return rows.map(toExam);
}

/** Birden fazla öğrencinin verilen tarihe kadarki (dahil) tüm denemeleri, eskiden yeniye (raporlar için). */
export async function getExamsUntil(studentIds: string[], untilDate: string): Promise<Exam[]> {
  if (studentIds.length === 0) return [];
  const rows = unwrap(
    await supabase
      .from('exams')
      .select(EXAM_SELECT)
      .in('student_id', studentIds)
      .lte('exam_date', untilDate)
      .order('exam_date', { ascending: true })
      .order('created_at', { ascending: true }),
  ) as unknown as ExamRow[];
  return rows.map(toExam);
}

/** Tek deneme; bulunamazsa (veya görme yetkisi yoksa) null. */
export async function getExam(id: string): Promise<Exam | null> {
  const row = unwrap(await supabase.from('exams').select(EXAM_SELECT).eq('id', id).maybeSingle()) as unknown as ExamRow | null;
  return row ? toExam(row) : null;
}

export interface ExamInput {
  id?: string; // Verilirse mevcut deneme güncellenir
  studentId: string;
  type: ExamType;
  name: string;
  date: string; // "YYYY-MM-DD"
  results: { subjectKey: string; correct: number; wrong: number }[];
}

/** Denemeyi ve tüm ders sonuçlarını tek işlemde kaydeder; denemenin id'sini döndürür. */
export async function saveExam(input: ExamInput): Promise<string> {
  return unwrap(
    await supabase.rpc('save_exam', {
      p_exam_id: input.id ?? null,
      p_student_id: input.studentId,
      p_exam_type: input.type,
      p_name: input.name.trim(),
      p_exam_date: input.date,
      p_results: input.results.map((r) => ({ subject_key: r.subjectKey, correct: r.correct, wrong: r.wrong })),
    }),
  );
}

export async function deleteExam(id: string): Promise<void> {
  const rows = unwrap(await supabase.from('exams').delete().eq('id', id).select('id'));
  if (rows.length === 0) throw new Error('Deneme bulunamadı. Silinmiş olabilir; sayfayı yenileyip tekrar dene.');
}

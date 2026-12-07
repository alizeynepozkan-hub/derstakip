/**
 * Ödev ve soru takibi.
 * - Öğretmen: ödev verir (aynı ödevi birden fazla öğrenciye), düzenler, siler.
 * - Öğrenci: çözdüğü soru sayısını günceller, ödevi tamamlandı olarak işaretler.
 * Güvenlik veri tabanında: öğretmen sadece kendi öğrencilerine ödev verebilir; öğrenci ödevin
 * başlığını, dersini, tarihini veya soru sayısını değiştiremez (homework_student_guard tetikleyicisi).
 */
import { supabase } from '@/lib/supabase';
import type { Homework } from '@/types';

import { toHomework, unwrap } from './mappers';

const STUDENT_JOIN = 'student:profiles!homework_student_id_fkey(full_name)';
const TEACHER_JOIN = 'teacher:profiles!homework_teacher_id_fkey(full_name)';

/** Öğretmenin verdiği tüm ödevler, teslim tarihine göre. */
export async function getTeacherHomework(teacherId: string): Promise<Homework[]> {
  const rows = unwrap(await supabase.from('homework').select(`*, ${STUDENT_JOIN}`).eq('teacher_id', teacherId).order('due_date').order('created_at'));
  return rows.map(toHomework);
}

/** Öğrenciye verilmiş tüm ödevler, teslim tarihine göre. */
export async function getStudentHomework(studentId: string): Promise<Homework[]> {
  const rows = unwrap(await supabase.from('homework').select(`*, ${TEACHER_JOIN}`).eq('student_id', studentId).order('due_date').order('created_at'));
  return rows.map(toHomework);
}

/** Tek ödev (öğretmen veya öğrenci, görmeye yetkili olduğu ödevi). Bulunamazsa null. */
export async function getHomework(id: string): Promise<Homework | null> {
  const row = unwrap(await supabase.from('homework').select(`*, ${STUDENT_JOIN}, ${TEACHER_JOIN}`).eq('id', id).maybeSingle());
  return row ? toHomework(row) : null;
}

export interface HomeworkInput {
  title: string;
  subject: string;
  dueDate: string; // "YYYY-MM-DD"
  questionCount: number;
}

/** Aynı ödevi seçilen her öğrenciye ayrı kayıt olarak verir. */
export async function createHomework(studentIds: string[], input: HomeworkInput): Promise<void> {
  unwrap(
    await supabase.from('homework').insert(
      studentIds.map((studentId) => ({
        student_id: studentId,
        title: input.title.trim(),
        subject: input.subject.trim(),
        due_date: input.dueDate,
        question_count: input.questionCount,
      })),
    ),
  );
}

/** RLS izin vermezse Supabase hata değil boş sonuç döndürür; bunu kullanıcıya hata olarak bildiririz. */
function ensureAffected(rows: unknown[]) {
  if (rows.length === 0) throw new Error('Ödev bulunamadı. Silinmiş olabilir; sayfayı yenileyip tekrar dene.');
}

export async function updateHomework(id: string, input: HomeworkInput): Promise<void> {
  ensureAffected(
    unwrap(
      await supabase
        .from('homework')
        .update({
          title: input.title.trim(),
          subject: input.subject.trim(),
          due_date: input.dueDate,
          question_count: input.questionCount,
        })
        .eq('id', id)
        .select('id'),
    ),
  );
}

export async function deleteHomework(id: string): Promise<void> {
  ensureAffected(unwrap(await supabase.from('homework').delete().eq('id', id).select('id')));
}

/** Öğrencinin ilerlemesi: çözülen soru sayısı ve tamamlanma zamanı (null = tamamlanmadı). */
export async function updateHomeworkProgress(id: string, solvedCount: number, completedAt: string | null): Promise<void> {
  ensureAffected(
    unwrap(
      await supabase
        .from('homework')
        .update({ solved_count: solvedCount, completed_at: completedAt })
        .eq('id', id)
        .select('id'),
    ),
  );
}

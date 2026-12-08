/**
 * Öğrenci yönetimi (öğretmen tarafı): öğrenci listesi, e-postayla ekleme, sınıf/hedef güncelleme,
 * listeden çıkarma ve öğrenci detayı.
 * Güvenlik veri tabanında (RLS): öğretmen sadece kendi bağlantılarını görür ve değiştirebilir.
 */
import { supabase } from '@/lib/supabase';
import type { ExamResult, ExamType, Homework, Lesson, Student } from '@/types';

import { EXAM_SUMMARY_SELECT, latestTypeTrend, toHomework, toLesson, unwrap } from './mappers';

type LinkRow = {
  student_id: string;
  grade: string;
  target: string;
  student: { full_name: string; email: string } | null;
};

const LINK_SELECT = 'student_id, grade, target, student:profiles!teacher_students_student_id_fkey(full_name, email)';

type LastExam = { net: number; type: ExamType };

/** Her öğrencinin en son denemesinin toplam neti ve türü (öğrenci id -> son deneme). */
async function getLastExams(studentIds: string[]): Promise<Map<string, LastExam>> {
  const result = new Map<string, LastExam>();
  if (studentIds.length === 0) return result;
  const exams = unwrap(
    await supabase
      .from('exams')
      .select('student_id, total_net, exam_type, exam_date')
      .in('student_id', studentIds)
      .order('exam_date', { ascending: false })
      .order('created_at', { ascending: false }),
  );
  for (const e of exams) {
    if (!result.has(e.student_id)) result.set(e.student_id, { net: Number(e.total_net), type: e.exam_type });
  }
  return result;
}

function toStudent(row: LinkRow, last: LastExam | null): Student {
  return {
    id: row.student_id,
    fullName: row.student?.full_name ?? '',
    email: row.student?.email ?? '',
    grade: row.grade,
    target: row.target,
    lastNet: last?.net ?? null,
    lastExamType: last?.type ?? null,
  };
}

/** Öğretmenin tüm öğrencileri, eklenme sırasına göre. */
export async function getStudents(teacherId: string): Promise<Student[]> {
  const links = unwrap(
    await supabase.from('teacher_students').select(LINK_SELECT).eq('teacher_id', teacherId).order('created_at'),
  ) as LinkRow[];
  const lastExams = await getLastExams(links.map((l) => l.student_id));
  return links.map((l) => toStudent(l, lastExams.get(l.student_id) ?? null));
}

export interface StudentInput {
  grade: string;
  target: string;
}

/** Kayıtlı bir öğrenciyi e-postasıyla öğretmene bağlar. Bulunamazsa veri tabanı Türkçe hata döndürür. */
export async function addStudentByEmail(email: string, input: StudentInput): Promise<string> {
  return unwrap(
    await supabase.rpc('add_student_by_email', {
      p_email: email.trim(),
      p_grade: input.grade.trim(),
      p_target: input.target.trim(),
    }),
  );
}

/** RLS izin vermezse Supabase hata değil boş sonuç döndürür; bunu kullanıcıya hata olarak bildiririz. */
function ensureAffected(rows: unknown[]) {
  if (rows.length === 0) throw new Error('Bu öğrenci listende bulunamadı. Sayfayı yenileyip tekrar dene.');
}

export async function updateStudent(teacherId: string, studentId: string, input: StudentInput): Promise<void> {
  ensureAffected(
    unwrap(
      await supabase
        .from('teacher_students')
        .update({ grade: input.grade.trim(), target: input.target.trim() })
        .eq('teacher_id', teacherId)
        .eq('student_id', studentId)
        .select('student_id'),
    ),
  );
}

/**
 * Öğrenciyi öğretmenin listesinden çıkarır ve bu öğretmenin o öğrenciye verdiği tüm ödevleri
 * (soru ve video ödevleri) siler. Öğrencinin hesabı, dersleri ve deneme sonuçları silinmez.
 * Önce ödevler silinir: bağlantı silme adımı başarısız olursa öğrenci listede kalır, tekrar denenebilir.
 */
export async function removeStudent(teacherId: string, studentId: string): Promise<void> {
  unwrap(await supabase.from('homework').delete().eq('teacher_id', teacherId).eq('student_id', studentId));
  unwrap(await supabase.from('video_assignments').delete().eq('teacher_id', teacherId).eq('student_id', studentId));
  unwrap(await supabase.from('plan_items').delete().eq('teacher_id', teacherId).eq('student_id', studentId));
  ensureAffected(
    unwrap(await supabase.from('teacher_students').delete().eq('teacher_id', teacherId).eq('student_id', studentId).select('student_id')),
  );
}

// ---------- Öğrenci detayı ----------

export interface StudentDetail {
  student: Student;
  addedAt: string; // ISO zaman
  exams: ExamResult[]; // En son girilen türün son 6 denemesi, eskiden yeniye
  examCount: number; // Tüm türlerde toplam deneme sayısı
  homework: Homework[]; // Önce bitmemişler (teslim tarihine göre), en fazla 5
  homeworkStats: {
    total: number;
    completed: number;
    late: number;
    solvedQuestions: number;
    totalQuestions: number;
  };
  upcomingLessons: Lesson[]; // Şu andan sonraki en fazla 5 ders
}

/** Öğrenci bu öğretmene bağlı değilse null döner. */
export async function getStudentDetail(teacherId: string, studentId: string): Promise<StudentDetail | null> {
  const [link, exams, homework, lessons] = await Promise.all([
    supabase
      .from('teacher_students')
      .select(`${LINK_SELECT}, created_at`)
      .eq('teacher_id', teacherId)
      .eq('student_id', studentId)
      .maybeSingle(),
    supabase
      .from('exams')
      .select(EXAM_SUMMARY_SELECT)
      .eq('student_id', studentId)
      .order('exam_date', { ascending: false })
      .order('created_at', { ascending: false }),
    supabase.from('homework').select('*').eq('teacher_id', teacherId).eq('student_id', studentId).order('due_date'),
    supabase
      .from('lessons')
      .select('id, subject, topic, starts_at, ends_at')
      .eq('teacher_id', teacherId)
      .eq('student_id', studentId)
      .gte('starts_at', new Date().toISOString())
      .order('starts_at')
      .limit(5),
  ]);

  const linkRow = unwrap(link) as (LinkRow & { created_at: string }) | null;
  if (!linkRow) return null;

  const examRows = unwrap(exams); // yeniden eskiye
  const allHomework = unwrap(homework).map(toHomework);
  const rows = unwrap(homework);
  const latest = examRows[0];

  return {
    student: toStudent(linkRow, latest ? { net: Number(latest.total_net), type: latest.exam_type } : null),
    addedAt: linkRow.created_at,
    exams: latestTypeTrend(examRows),
    examCount: examRows.length,
    homework: [...allHomework.filter((h) => h.status !== 'completed'), ...allHomework.filter((h) => h.status === 'completed').reverse()].slice(0, 5),
    homeworkStats: {
      total: allHomework.length,
      completed: allHomework.filter((h) => h.status === 'completed').length,
      late: allHomework.filter((h) => h.status === 'late').length,
      solvedQuestions: rows.reduce((sum, h) => sum + h.solved_count, 0),
      totalQuestions: rows.reduce((sum, h) => sum + h.question_count, 0),
    },
    upcomingLessons: unwrap(lessons).map(toLesson),
  };
}

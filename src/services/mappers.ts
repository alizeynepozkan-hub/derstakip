/**
 * Servislerin ortak yardımcıları: veri tabanı satırlarını ekranların kullandığı tiplere
 * (src/types/index.ts) dönüştürür ve Supabase hatalarını fırlatır.
 */
import type { Tables } from '@/types/database';
import type { ExamResult, Homework, HomeworkStatus, Lesson } from '@/types';
import { formatTime, toDateString } from '@/utils/date';

/** Supabase hatası varsa fırlatır, yoksa veriyi döndürür. */
export function unwrap<T>(result: { data: T | null; error: unknown }): T {
  if (result.error) throw result.error;
  return result.data as T;
}

export function homeworkStatus(row: Pick<Tables<'homework'>, 'completed_at' | 'due_date'>): HomeworkStatus {
  if (row.completed_at) return 'completed';
  return row.due_date < toDateString(new Date()) ? 'late' : 'pending';
}

export type HomeworkRow = Tables<'homework'> & {
  student?: { full_name: string } | null;
  teacher?: { full_name: string } | null;
};

export function toHomework(row: HomeworkRow): Homework {
  return {
    id: row.id,
    title: row.title,
    subject: row.subject,
    studentId: row.student_id,
    studentName: row.student?.full_name,
    teacherName: row.teacher?.full_name,
    dueDate: row.due_date,
    questionCount: row.question_count,
    solvedCount: row.solved_count,
    completedAt: row.completed_at,
    status: homeworkStatus(row),
  };
}

export const EXAM_SUMMARY_SELECT = 'id, name, exam_type, exam_date, total_net';
export type ExamSummaryRow = Pick<Tables<'exams'>, 'id' | 'name' | 'exam_type' | 'exam_date' | 'total_net'>;

export function toExamResult(row: ExamSummaryRow): ExamResult {
  return { id: row.id, name: row.name, type: row.exam_type, date: row.exam_date, totalNet: Number(row.total_net) };
}

/**
 * Panolardaki net grafiği için: en son girilen deneme türünün (LGS / TYT / AYT) son `limit` denemesi,
 * eskiden yeniye. Farklı türlerin netleri karşılaştırılamayacağı için karıştırılmaz.
 * rows: yeniden eskiye sıralı olmalıdır.
 */
export function latestTypeTrend(rows: ExamSummaryRow[], limit = 6): ExamResult[] {
  if (rows.length === 0) return [];
  const type = rows[0].exam_type;
  return rows
    .filter((r) => r.exam_type === type)
    .slice(0, limit)
    .map(toExamResult)
    .reverse();
}

export type LessonRow = Pick<Tables<'lessons'>, 'id' | 'subject' | 'topic' | 'starts_at' | 'ends_at'> & {
  student?: { full_name: string } | null;
  teacher?: { full_name: string } | null;
};

export function toLesson(row: LessonRow): Lesson {
  return {
    id: row.id,
    subject: row.subject,
    topic: row.topic,
    studentName: row.student?.full_name,
    teacherName: row.teacher?.full_name,
    date: toDateString(new Date(row.starts_at)),
    startTime: formatTime(row.starts_at),
    endTime: formatTime(row.ends_at),
  };
}

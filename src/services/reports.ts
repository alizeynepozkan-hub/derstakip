/**
 * Haftalık raporlar (öğretmen): seçilen haftada (Pazartesi–Pazar) her öğrencinin ödevleri, video ödevleri,
 * denemeleri ve dersleri. Tek öğrenci raporu ve sınıf özeti aynı verilerden üretilir.
 *
 * Haftaya dahil edilenler:
 * - Ödev / video ödevi: o hafta verilen, teslim (son) tarihi o hafta olan veya o hafta tamamlanan/izlenen.
 * - Deneme: tarihi o hafta olan (önceki aynı tür denemeyle net farkı hesaplanır).
 * - Ders: o hafta başlayan.
 */
import { supabase } from '@/lib/supabase';
import type { Exam, ExamResult, Homework, Lesson, Student, VideoAssignment } from '@/types';
import { addDays, parseLocalDate, toDateString } from '@/utils/date';

import { getExamsUntil } from './exams';
import { toHomework, toLesson, unwrap, type LessonRow } from './mappers';
import { getStudents } from './students';
import { toAssignment } from './videos';

export interface ReportExam extends Exam {
  /** Aynı türdeki bir önceki denemenin toplam neti (yoksa null). */
  previousNet: number | null;
}

export interface WeeklyReport {
  student: Student;
  weekStart: string; // Pazartesi "YYYY-MM-DD"
  weekEnd: string; // Pazar "YYYY-MM-DD"
  homework: Homework[];
  homeworkStats: { total: number; completed: number; late: number; open: number; solvedQuestions: number; totalQuestions: number };
  videos: VideoAssignment[];
  videoStats: { total: number; watched: number };
  exams: ReportExam[]; // Bu haftaki denemeler, eskiden yeniye
  trend: ExamResult[]; // Son denemenin türünde, hafta sonuna kadarki son 6 deneme (eskiden yeniye)
  lessons: Lesson[];
}

/** Haftanın sınırları: tarih metinleri ve zaman damgası sorguları için ISO aralığı [start, end). */
export function weekBounds(weekStart: string) {
  const start = parseLocalDate(weekStart);
  const endExclusive = addDays(start, 7);
  return {
    weekStart,
    weekEnd: toDateString(addDays(start, 6)),
    isoStart: start.toISOString(),
    isoEnd: endExclusive.toISOString(),
  };
}

/**
 * Öğretmenin öğrencileri için haftalık raporlar (öğrenci sırasıyla).
 * studentId verilirse sadece o öğrencinin raporu döner (öğrenci listede değilse boş dizi).
 */
export async function getWeeklyReports(teacherId: string, weekStart: string, studentId?: string): Promise<WeeklyReport[]> {
  const { weekEnd, isoStart, isoEnd } = weekBounds(weekStart);
  const students = (await getStudents(teacherId)).filter((s) => !studentId || s.id === studentId);
  const ids = students.map((s) => s.id);
  if (ids.length === 0) return [];

  const inWeek = (column: string) => `and(${column}.gte.${isoStart},${column}.lt.${isoEnd})`;
  const dueInWeek = `and(due_date.gte.${weekStart},due_date.lte.${weekEnd})`;

  const [homeworkRes, videosRes, exams, lessonsRes] = await Promise.all([
    supabase
      .from('homework')
      .select('*')
      .eq('teacher_id', teacherId)
      .in('student_id', ids)
      .or([dueInWeek, inWeek('completed_at'), inWeek('created_at')].join(','))
      .order('due_date'),
    supabase
      .from('video_assignments')
      .select('*')
      .eq('teacher_id', teacherId)
      .in('student_id', ids)
      .or([dueInWeek, inWeek('watched_at'), inWeek('created_at')].join(','))
      .order('created_at'),
    getExamsUntil(ids, weekEnd),
    supabase
      .from('lessons')
      .select('id, subject, topic, starts_at, ends_at, student_id')
      .eq('teacher_id', teacherId)
      .in('student_id', ids)
      .gte('starts_at', isoStart)
      .lt('starts_at', isoEnd)
      .order('starts_at'),
  ]);

  const homeworkRows = unwrap(homeworkRes);
  const videoRows = unwrap(videosRes);
  const lessonRows = unwrap(lessonsRes) as (LessonRow & { student_id: string })[];

  return students.map((student) => {
    const hwRows = homeworkRows.filter((h) => h.student_id === student.id);
    const homework = hwRows.map(toHomework);
    const videos = videoRows.filter((v) => v.student_id === student.id).map(toAssignment);

    // Denemeler: önceki aynı tür denemeyle karşılaştırma için tüm geçmiş kullanılır.
    const history = exams.filter((e) => e.studentId === student.id); // eskiden yeniye
    const weekExams: ReportExam[] = history
      .map((exam, i) => {
        const previous = history.slice(0, i).reverse().find((e) => e.type === exam.type);
        return { ...exam, previousNet: previous?.totalNet ?? null };
      })
      .filter((e) => e.date >= weekStart && e.date <= weekEnd);
    const latestType = history.at(-1)?.type;
    const trend = history
      .filter((e) => e.type === latestType)
      .slice(-6)
      .map(({ id, name, type, date, totalNet }) => ({ id, name, type, date, totalNet }));

    return {
      student,
      weekStart,
      weekEnd,
      homework,
      homeworkStats: {
        total: homework.length,
        completed: homework.filter((h) => h.status === 'completed').length,
        late: homework.filter((h) => h.status === 'late').length,
        open: homework.filter((h) => h.status === 'pending').length,
        solvedQuestions: hwRows.reduce((sum, h) => sum + h.solved_count, 0),
        totalQuestions: hwRows.reduce((sum, h) => sum + h.question_count, 0),
      },
      videos,
      videoStats: { total: videos.length, watched: videos.filter((v) => v.watchedAt).length },
      exams: weekExams,
      trend,
      lessons: lessonRows.filter((l) => l.student_id === student.id).map(toLesson),
    };
  });
}

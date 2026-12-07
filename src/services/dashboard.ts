/**
 * Ana sayfa (pano) verileri. Öğretmen ve öğrenci panolarının ihtiyaç duyduğu tüm sorgular burada;
 * sonuçlar ekranların kullandığı tiplere (src/types/index.ts) dönüştürülür.
 * Güvenlik veri tabanında (RLS) sağlandığı için her kullanıcı sadece görmeye yetkili olduğu satırları alır.
 */
import { supabase } from '@/lib/supabase';
import type { ExamResult, ExamType, Homework, Lesson, Student } from '@/types';
import { addDays, startOfDay, startOfWeek, toDateString } from '@/utils/date';

import { EXAM_SUMMARY_SELECT, latestTypeTrend, toHomework, toLesson, unwrap } from './mappers';
import { getStudents } from './students';

const todayRange = () => {
  const start = startOfDay();
  return { from: start.toISOString(), to: addDays(start, 1).toISOString() };
};

// ---------- Öğretmen panosu ----------

export interface TeacherDashboard {
  students: Student[];
  todayLessons: Lesson[];
  pendingHomework: Homework[];
  stats: {
    studentCount: number;
    weeklyLessonCount: number;
    pendingHomeworkCount: number;
    /** Öğrencilerin son deneme netlerinin ortalaması (en çok kullanılan deneme türünde, örn. TYT). */
    averageNet: number | null;
    averageNetType: ExamType | null;
  };
}

/**
 * Farklı türlerin (LGS / TYT / AYT) netleri birlikte ortalanamaz: öğrencilerin son denemelerinde
 * en sık görülen türü seçer ve sadece o türdeki son netlerin ortalamasını alır.
 */
function averageLastNet(students: Student[]): { averageNet: number | null; averageNetType: ExamType | null } {
  const withNet = students.filter((s) => s.lastNet != null && s.lastExamType != null);
  if (withNet.length === 0) return { averageNet: null, averageNetType: null };
  const counts = new Map<ExamType, number>();
  for (const s of withNet) counts.set(s.lastExamType!, (counts.get(s.lastExamType!) ?? 0) + 1);
  const type = [...counts.entries()].sort((a, b) => b[1] - a[1])[0][0];
  const nets = withNet.filter((s) => s.lastExamType === type).map((s) => s.lastNet!);
  return { averageNet: nets.reduce((a, b) => a + b, 0) / nets.length, averageNetType: type };
}

export async function getTeacherDashboard(teacherId: string): Promise<TeacherDashboard> {
  const { from, to } = todayRange();
  const weekStart = startOfWeek();

  const [students, lessons, weekCount, homework, pendingCount] = await Promise.all([
    getStudents(teacherId),
    supabase
      .from('lessons')
      .select('id, subject, topic, starts_at, ends_at, student:profiles!lessons_student_id_fkey(full_name)')
      .eq('teacher_id', teacherId)
      .gte('starts_at', from)
      .lt('starts_at', to)
      .order('starts_at'),
    supabase
      .from('lessons')
      .select('id', { count: 'exact', head: true })
      .eq('teacher_id', teacherId)
      .gte('starts_at', weekStart.toISOString())
      .lt('starts_at', addDays(weekStart, 7).toISOString()),
    supabase
      .from('homework')
      .select('*, student:profiles!homework_student_id_fkey(full_name)')
      .eq('teacher_id', teacherId)
      .is('completed_at', null)
      .order('due_date')
      .limit(5),
    supabase
      .from('homework')
      .select('id', { count: 'exact', head: true })
      .eq('teacher_id', teacherId)
      .is('completed_at', null),
  ]);

  if (weekCount.error) throw weekCount.error;
  if (pendingCount.error) throw pendingCount.error;

  return {
    students,
    todayLessons: unwrap(lessons).map(toLesson),
    pendingHomework: unwrap(homework).map(toHomework),
    stats: {
      studentCount: students.length,
      weeklyLessonCount: weekCount.count ?? 0,
      pendingHomeworkCount: pendingCount.count ?? 0,
      ...averageLastNet(students),
    },
  };
}

// ---------- Öğrenci panosu ----------

export interface StudentDashboard {
  todayLessons: Lesson[];
  homework: Homework[];
  exams: ExamResult[]; // En son girilen türün (örn. TYT) son 6 denemesi, eskiden yeniye
  weekly: {
    solvedQuestions: number;
    totalQuestions: number;
    completedHomework: number;
    totalHomework: number;
  };
}

export async function getStudentDashboard(studentId: string): Promise<StudentDashboard> {
  const { from, to } = todayRange();
  const weekStart = startOfWeek();

  const [lessons, homework, weekHomework, exams] = await Promise.all([
    supabase
      .from('lessons')
      .select('id, subject, topic, starts_at, ends_at, teacher:profiles!lessons_teacher_id_fkey(full_name)')
      .eq('student_id', studentId)
      .gte('starts_at', from)
      .lt('starts_at', to)
      .order('starts_at'),
    // Önce bitmemiş ödevler (teslim tarihine göre), sonra son tamamlananlar
    supabase
      .from('homework')
      .select('*')
      .eq('student_id', studentId)
      .order('completed_at', { ascending: true, nullsFirst: true })
      .order('due_date')
      .limit(5),
    supabase
      .from('homework')
      .select('question_count, solved_count, completed_at')
      .eq('student_id', studentId)
      .gte('due_date', toDateString(weekStart))
      .lt('due_date', toDateString(addDays(weekStart, 7))),
    supabase
      .from('exams')
      .select(EXAM_SUMMARY_SELECT)
      .eq('student_id', studentId)
      .order('exam_date', { ascending: false })
      .order('created_at', { ascending: false })
      .limit(30),
  ]);

  const week = unwrap(weekHomework);

  return {
    todayLessons: unwrap(lessons).map(toLesson),
    homework: unwrap(homework).map(toHomework),
    exams: latestTypeTrend(unwrap(exams)),
    weekly: {
      solvedQuestions: week.reduce((sum, h) => sum + h.solved_count, 0),
      totalQuestions: week.reduce((sum, h) => sum + h.question_count, 0),
      completedHomework: week.filter((h) => h.completed_at).length,
      totalHomework: week.length,
    },
  };
}

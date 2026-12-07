/**
 * Ana sayfa (pano) verileri. Öğretmen ve öğrenci panolarının ihtiyaç duyduğu tüm sorgular burada;
 * sonuçlar ekranların kullandığı tiplere (src/types/index.ts) dönüştürülür.
 * Güvenlik veri tabanında (RLS) sağlandığı için her kullanıcı sadece görmeye yetkili olduğu satırları alır.
 */
import { supabase } from '@/lib/supabase';
import type { Tables } from '@/types/database';
import type { ExamResult, Homework, HomeworkStatus, Lesson, Student } from '@/types';
import { addDays, formatTime, startOfDay, startOfWeek, toDateString } from '@/utils/date';

// ---------- Ortak dönüştürücüler ----------

function homeworkStatus(row: Pick<Tables<'homework'>, 'completed_at' | 'due_date'>): HomeworkStatus {
  if (row.completed_at) return 'completed';
  return row.due_date < toDateString(new Date()) ? 'late' : 'pending';
}

type HomeworkRow = Tables<'homework'> & { student?: { full_name: string } | null };

function toHomework(row: HomeworkRow): Homework {
  return {
    id: row.id,
    title: row.title,
    subject: row.subject,
    studentName: row.student?.full_name,
    dueDate: row.due_date,
    questionCount: row.question_count,
    solvedCount: row.solved_count,
    status: homeworkStatus(row),
  };
}

type LessonRow = Pick<Tables<'lessons'>, 'id' | 'subject' | 'topic' | 'starts_at' | 'ends_at'> & {
  student?: { full_name: string } | null;
  teacher?: { full_name: string } | null;
};

function toLesson(row: LessonRow): Lesson {
  return {
    id: row.id,
    subject: row.subject,
    topic: row.topic,
    studentName: row.student?.full_name,
    teacherName: row.teacher?.full_name,
    startTime: formatTime(row.starts_at),
    endTime: formatTime(row.ends_at),
  };
}

/** Supabase hatası varsa fırlatır, yoksa veriyi döndürür. */
function unwrap<T>(result: { data: T | null; error: unknown }): T {
  if (result.error) throw result.error;
  return result.data as T;
}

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
    averageNet: number | null; // Öğrencilerin son deneme netlerinin ortalaması
  };
}

export async function getTeacherDashboard(teacherId: string): Promise<TeacherDashboard> {
  const { from, to } = todayRange();
  const weekStart = startOfWeek();

  const [links, lessons, weekCount, homework, pendingCount] = await Promise.all([
    supabase
      .from('teacher_students')
      .select('student_id, grade, target, student:profiles!teacher_students_student_id_fkey(full_name)')
      .eq('teacher_id', teacherId)
      .order('created_at'),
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

  const linkRows = unwrap(links);
  const studentIds = linkRows.map((l) => l.student_id);

  // Her öğrencinin en son deneme neti
  const lastNetByStudent = new Map<string, number>();
  if (studentIds.length > 0) {
    const exams = unwrap(
      await supabase
        .from('exams')
        .select('student_id, total_net, exam_date')
        .in('student_id', studentIds)
        .order('exam_date', { ascending: false })
        .order('created_at', { ascending: false }),
    );
    for (const e of exams) {
      if (!lastNetByStudent.has(e.student_id)) lastNetByStudent.set(e.student_id, Number(e.total_net));
    }
  }

  const students: Student[] = linkRows.map((l) => ({
    id: l.student_id,
    fullName: l.student?.full_name ?? '',
    grade: l.grade,
    target: l.target,
    lastNet: lastNetByStudent.get(l.student_id) ?? null,
  }));

  const nets = [...lastNetByStudent.values()];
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
      averageNet: nets.length ? nets.reduce((a, b) => a + b, 0) / nets.length : null,
    },
  };
}

// ---------- Öğrenci panosu ----------

export interface StudentDashboard {
  todayLessons: Lesson[];
  homework: Homework[];
  exams: ExamResult[]; // Eskiden yeniye, son 6 deneme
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
      .select('id, name, exam_date, total_net')
      .eq('student_id', studentId)
      .order('exam_date', { ascending: false })
      .order('created_at', { ascending: false })
      .limit(6),
  ]);

  const week = unwrap(weekHomework);

  return {
    todayLessons: unwrap(lessons).map(toLesson),
    homework: unwrap(homework).map(toHomework),
    exams: unwrap(exams)
      .map((e) => ({ id: e.id, name: e.name, date: e.exam_date, totalNet: Number(e.total_net) }))
      .reverse(),
    weekly: {
      solvedQuestions: week.reduce((sum, h) => sum + h.solved_count, 0),
      totalQuestions: week.reduce((sum, h) => sum + h.question_count, 0),
      completedHomework: week.filter((h) => h.completed_at).length,
      totalHomework: week.length,
    },
  };
}

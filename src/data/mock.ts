/**
 * Geçici örnek veriler.
 * Veri tabanı bağlantısı kurulana kadar arayüzlerin dolu görünmesini sağlar.
 * Supabase aşamasında bu dosyanın yerini servis fonksiyonları (src/services) alacak.
 */
import type { ExamResult, Homework, Lesson, Student } from '@/types';

const today = new Date();
const addDays = (days: number) => {
  const d = new Date(today);
  d.setDate(d.getDate() + days);
  return d.toISOString();
};

// ---------- Öğretmen görünümü ----------

export const teacherStudents: Student[] = [
  { id: 's1', fullName: 'Elif Yılmaz', grade: '12. Sınıf', target: 'YKS - Sayısal', lastNet: 92.5 },
  { id: 's2', fullName: 'Mert Kaya', grade: '11. Sınıf', target: 'YKS - Eşit Ağırlık', lastNet: 74.25 },
  { id: 's3', fullName: 'Zeynep Demir', grade: '8. Sınıf', target: 'LGS', lastNet: 81 },
  { id: 's4', fullName: 'Can Öztürk', grade: '12. Sınıf', target: 'YKS - Sayısal', lastNet: 66.75 },
];

export const teacherTodayLessons: Lesson[] = [
  { id: 'l1', subject: 'Matematik', topic: 'Türev Uygulamaları', studentName: 'Elif Yılmaz', startTime: '10:00', endTime: '11:00' },
  { id: 'l2', subject: 'Geometri', topic: 'Çemberde Açılar', studentName: 'Mert Kaya', startTime: '13:30', endTime: '14:30' },
  { id: 'l3', subject: 'Matematik', topic: 'Üslü Sayılar', studentName: 'Zeynep Demir', startTime: '16:00', endTime: '17:00' },
];

export const teacherPendingHomework: Homework[] = [
  { id: 'h1', title: 'Türev Test 3', subject: 'Matematik', studentName: 'Elif Yılmaz', dueDate: addDays(1), questionCount: 40, solvedCount: 28, status: 'pending' },
  { id: 'h2', title: 'Paragraf Çalışması', subject: 'Türkçe', studentName: 'Can Öztürk', dueDate: addDays(-1), questionCount: 30, solvedCount: 12, status: 'late' },
  { id: 'h3', title: 'Çember Soru Bankası', subject: 'Geometri', studentName: 'Mert Kaya', dueDate: addDays(3), questionCount: 25, solvedCount: 0, status: 'pending' },
];

export const teacherStats = {
  studentCount: teacherStudents.length,
  weeklyLessonCount: 14,
  pendingHomeworkCount: teacherPendingHomework.length,
  averageNet: 78.6,
};

// ---------- Öğrenci görünümü ----------

export const studentTodayLessons: Lesson[] = [
  { id: 'sl1', subject: 'Matematik', topic: 'Türev Uygulamaları', teacherName: 'Ayşe Öğretmen', startTime: '10:00', endTime: '11:00' },
  { id: 'sl2', subject: 'Fizik', topic: 'Elektrik Akımı', teacherName: 'Ayşe Öğretmen', startTime: '15:00', endTime: '16:00' },
];

export const studentHomework: Homework[] = [
  { id: 'sh1', title: 'Türev Test 3', subject: 'Matematik', dueDate: addDays(1), questionCount: 40, solvedCount: 28, status: 'pending' },
  { id: 'sh2', title: 'Elektrik Soru Seti', subject: 'Fizik', dueDate: addDays(2), questionCount: 20, solvedCount: 5, status: 'pending' },
  { id: 'sh3', title: 'Paragraf 10 Gün', subject: 'Türkçe', dueDate: addDays(-2), questionCount: 30, solvedCount: 30, status: 'completed' },
];

export const studentExams: ExamResult[] = [
  { id: 'e1', name: 'TYT Deneme 1', date: addDays(-28), totalNet: 78.25 },
  { id: 'e2', name: 'TYT Deneme 2', date: addDays(-21), totalNet: 83.5 },
  { id: 'e3', name: 'TYT Deneme 3', date: addDays(-14), totalNet: 86 },
  { id: 'e4', name: 'TYT Deneme 4', date: addDays(-7), totalNet: 92.5 },
];

export const studentWeeklySummary = {
  solvedQuestions: 412,
  weeklyGoal: 500,
  completedHomework: 5,
  totalHomework: 7,
};

/**
 * Uygulama genelinde kullanılan veri tipleri.
 * Supabase bağlantısı kurulduğunda tablo yapıları bu tiplerle eşleştirilecek.
 */

export type UserRole = 'teacher' | 'student';

export interface User {
  id: string;
  fullName: string;
  email: string;
  role: UserRole;
}

export interface Student {
  id: string;
  fullName: string;
  grade: string; // Örn: "12. Sınıf"
  target: string; // Örn: "YKS - Sayısal"
  lastNet: number; // Son deneme toplam neti
}

export interface Lesson {
  id: string;
  subject: string; // Ders adı
  topic: string; // İşlenecek konu
  studentName?: string; // Öğretmen görünümünde dersin öğrencisi
  teacherName?: string; // Öğrenci görünümünde dersin öğretmeni
  startTime: string; // "HH:mm"
  endTime: string;
}

export type HomeworkStatus = 'pending' | 'completed' | 'late';

export interface Homework {
  id: string;
  title: string;
  subject: string;
  studentName?: string;
  dueDate: string; // ISO tarih
  questionCount: number;
  solvedCount: number;
  status: HomeworkStatus;
}

export interface ExamResult {
  id: string;
  name: string; // Örn: "TYT Deneme 5"
  date: string; // ISO tarih
  totalNet: number;
}

/**
 * Ekranların kullandığı veri tipleri.
 * Veri tabanı satırları (src/types/database.ts) servis katmanında (src/services) bu tiplere dönüştürülür;
 * böylece ekranlar veri tabanı sütun adlarına bağımlı kalmaz.
 */
import type { UserRole } from './database';

export type { UserRole };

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
  lastNet: number | null; // Son deneme toplam neti (henüz deneme yoksa null)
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
  dueDate: string; // "YYYY-MM-DD"
  questionCount: number;
  solvedCount: number;
  status: HomeworkStatus;
}

export interface ExamResult {
  id: string;
  name: string; // Örn: "TYT Deneme 5"
  date: string; // "YYYY-MM-DD"
  totalNet: number;
}

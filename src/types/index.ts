/**
 * Ekranların kullandığı veri tipleri.
 * Veri tabanı satırları (src/types/database.ts) servis katmanında (src/services) bu tiplere dönüştürülür;
 * böylece ekranlar veri tabanı sütun adlarına bağımlı kalmaz.
 */
import type { ExamType, PlanKind, UserRole } from './database';

export type { ExamType, PlanKind, UserRole };

/** Günlük programın tek bir zaman bloğu (ör. 15:30–16:30 Matematik · Kareköklü İfadeler · 30 soru). */
export interface PlanItem {
  id: string;
  studentId: string;
  date: string; // "YYYY-MM-DD"
  startTime: string; // "HH:mm"
  endTime: string | null; // "HH:mm"; boşsa tek saat (ör. "23:20 Gün sonu değerlendirmesi")
  kind: PlanKind;
  examType: ExamType | null;
  subjectKey: string | null;
  topic: string;
  subtopic: string;
  questionCount: number | null;
  title: string;
  detail: string;
  doneAt: string | null;
}

export interface User {
  id: string;
  fullName: string;
  email: string;
  role: UserRole;
}

export interface Student {
  id: string;
  fullName: string;
  email: string;
  grade: string; // Örn: "12. Sınıf"
  target: string; // Örn: "YKS - Sayısal"
  lastNet: number | null; // Son deneme toplam neti (henüz deneme yoksa null)
  lastExamType: ExamType | null; // Son denemenin türü (LGS / TYT / AYT)
}

export interface Lesson {
  id: string;
  subject: string; // Ders adı
  topic: string; // İşlenecek konu
  studentName?: string; // Öğretmen görünümünde dersin öğrencisi
  teacherName?: string; // Öğrenci görünümünde dersin öğretmeni
  date: string; // "YYYY-MM-DD" (yerel saat)
  startTime: string; // "HH:mm"
  endTime: string;
}

export type HomeworkStatus = 'pending' | 'completed' | 'late';

export interface Homework {
  id: string;
  title: string;
  subject: string;
  studentId: string;
  studentName?: string; // Öğretmen görünümünde ödevin öğrencisi
  teacherName?: string; // Öğrenci görünümünde ödevi veren öğretmen
  dueDate: string; // "YYYY-MM-DD"
  questionCount: number;
  solvedCount: number;
  completedAt: string | null; // ISO zaman; tamamlanmadıysa null
  status: HomeworkStatus;
}

/** Öğretmenin video kütüphanesindeki YouTube playlist'i (sadece öğretmen görür). */
export interface Playlist {
  id: string; // Veri tabanı kaydının kimliği
  youtubePlaylistId: string;
  title: string;
  channelTitle: string;
  thumbnailUrl: string;
}

/** YouTube'dan okunan playlist videosu. */
export interface PlaylistVideo {
  videoId: string;
  title: string;
  thumbnailUrl: string;
  durationSeconds: number | null;
  position: number;
}

/** Öğrenciye ödev olarak verilen video. */
export interface VideoAssignment {
  id: string;
  studentId: string;
  studentName?: string; // Öğretmen görünümünde
  teacherName?: string; // Öğrenci görünümünde
  videoId: string;
  title: string;
  thumbnailUrl: string;
  durationSeconds: number | null;
  playlistTitle: string;
  note: string;
  dueDate: string | null; // "YYYY-MM-DD"
  watchedAt: string | null;
  createdAt: string;
}

/** Deneme özeti (panolardaki net grafiği için). */
export interface ExamResult {
  id: string;
  name: string; // Örn: "TYT Deneme 5"
  type: ExamType;
  date: string; // "YYYY-MM-DD"
  totalNet: number;
}

/** Bir denemedeki tek dersin sonucu. */
export interface SubjectResult {
  subjectKey: string;
  correct: number;
  wrong: number;
  blank: number;
  questionCount: number;
  net: number;
}

/** Ders bazında sonuçlarıyla birlikte deneme. */
export interface Exam extends ExamResult {
  studentId: string;
  results: SubjectResult[]; // Sınav tanımındaki ders sırasıyla; girilmeyen dersler yer almaz
}

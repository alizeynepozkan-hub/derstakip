/**
 * Supabase veri tabanının TypeScript karşılığı (supabase/migrations/*_init.sql ile birebir).
 * Supabase istemcisi bu tiplerle oluşturulduğu için sorgu sonuçları otomatik tiplenir.
 *
 * Şema değiştiğinde bu dosya güncellenmeli. Supabase CLI kuruluysa otomatik üretilebilir:
 *   npx supabase gen types typescript --project-id <proje-kodu> > src/types/database.ts
 */

export type UserRole = 'teacher' | 'student';
export type ExamType = 'LGS' | 'TYT' | 'AYT';
/** Günlük program bloğu türü (plan_items.kind). */
export type PlanKind = 'study' | 'private' | 'school' | 'rest' | 'meal' | 'review' | 'exam' | 'reading' | 'other';

type Timestamps = { created_at: string };

export type Database = {
  public: {
    Tables: {
      profiles: {
        Row: { id: string; full_name: string; email: string; role: UserRole } & Timestamps;
        Insert: never; // Profiller sadece kayıt tetikleyicisiyle oluşturulur
        Update: { full_name?: string };
        Relationships: [];
      };
      teacher_students: {
        Row: { teacher_id: string; student_id: string; grade: string; target: string } & Timestamps;
        Insert: { teacher_id: string; student_id: string; grade?: string; target?: string };
        Update: { grade?: string; target?: string };
        Relationships: [
          { foreignKeyName: 'teacher_students_student_id_fkey'; columns: ['student_id']; isOneToOne: false; referencedRelation: 'profiles'; referencedColumns: ['id'] },
          { foreignKeyName: 'teacher_students_teacher_id_fkey'; columns: ['teacher_id']; isOneToOne: false; referencedRelation: 'profiles'; referencedColumns: ['id'] },
        ];
      };
      lessons: {
        Row: {
          id: string;
          teacher_id: string;
          student_id: string;
          subject: string;
          topic: string;
          starts_at: string;
          ends_at: string;
        } & Timestamps;
        Insert: { student_id: string; subject: string; topic?: string; starts_at: string; ends_at: string; teacher_id?: string };
        Update: { student_id?: string; subject?: string; topic?: string; starts_at?: string; ends_at?: string };
        Relationships: [
          { foreignKeyName: 'lessons_student_id_fkey'; columns: ['student_id']; isOneToOne: false; referencedRelation: 'profiles'; referencedColumns: ['id'] },
          { foreignKeyName: 'lessons_teacher_id_fkey'; columns: ['teacher_id']; isOneToOne: false; referencedRelation: 'profiles'; referencedColumns: ['id'] },
        ];
      };
      homework: {
        Row: {
          id: string;
          teacher_id: string;
          student_id: string;
          title: string;
          subject: string;
          due_date: string; // "YYYY-MM-DD"
          question_count: number;
          solved_count: number;
          completed_at: string | null;
        } & Timestamps;
        Insert: {
          student_id: string;
          title: string;
          subject: string;
          due_date: string;
          question_count?: number;
          solved_count?: number;
          teacher_id?: string;
        };
        Update: {
          title?: string;
          subject?: string;
          due_date?: string;
          question_count?: number;
          solved_count?: number;
          completed_at?: string | null;
        };
        Relationships: [
          { foreignKeyName: 'homework_student_id_fkey'; columns: ['student_id']; isOneToOne: false; referencedRelation: 'profiles'; referencedColumns: ['id'] },
          { foreignKeyName: 'homework_teacher_id_fkey'; columns: ['teacher_id']; isOneToOne: false; referencedRelation: 'profiles'; referencedColumns: ['id'] },
        ];
      };
      exams: {
        Row: {
          id: string;
          student_id: string;
          created_by: string;
          name: string;
          exam_type: ExamType;
          exam_date: string; // "YYYY-MM-DD"
          total_net: number; // Ders netlerinin toplamı (veri tabanı tetikleyicisi günceller)
        } & Timestamps;
        // Denemeler save_exam fonksiyonuyla kaydedilir; doğrudan ekleme/güncelleme kullanılmaz.
        Insert: { name: string; exam_type: ExamType; total_net: number; exam_date?: string; student_id?: string; created_by?: string };
        Update: { name?: string; exam_date?: string };
        Relationships: [
          { foreignKeyName: 'exams_student_id_fkey'; columns: ['student_id']; isOneToOne: false; referencedRelation: 'profiles'; referencedColumns: ['id'] },
          { foreignKeyName: 'exams_created_by_fkey'; columns: ['created_by']; isOneToOne: false; referencedRelation: 'profiles'; referencedColumns: ['id'] },
        ];
      };
      teacher_playlists: {
        Row: {
          id: string;
          teacher_id: string;
          youtube_playlist_id: string;
          title: string;
          channel_title: string;
          thumbnail_url: string;
        } & Timestamps;
        Insert: { youtube_playlist_id: string; title?: string; channel_title?: string; thumbnail_url?: string; teacher_id?: string };
        Update: { title?: string; channel_title?: string; thumbnail_url?: string };
        Relationships: [];
      };
      video_assignments: {
        Row: {
          id: string;
          teacher_id: string;
          student_id: string;
          youtube_video_id: string;
          title: string;
          thumbnail_url: string;
          duration_seconds: number | null;
          playlist_title: string;
          note: string;
          due_date: string | null; // "YYYY-MM-DD"
          watched_at: string | null;
        } & Timestamps;
        Insert: {
          student_id: string;
          youtube_video_id: string;
          title: string;
          thumbnail_url?: string;
          duration_seconds?: number | null;
          playlist_title?: string;
          note?: string;
          due_date?: string | null;
          teacher_id?: string;
        };
        Update: { note?: string; due_date?: string | null; watched_at?: string | null };
        Relationships: [
          { foreignKeyName: 'video_assignments_student_id_fkey'; columns: ['student_id']; isOneToOne: false; referencedRelation: 'profiles'; referencedColumns: ['id'] },
          { foreignKeyName: 'video_assignments_teacher_id_fkey'; columns: ['teacher_id']; isOneToOne: false; referencedRelation: 'profiles'; referencedColumns: ['id'] },
        ];
      };
      plan_items: {
        Row: {
          id: string;
          teacher_id: string;
          student_id: string;
          plan_date: string; // "YYYY-MM-DD"
          start_time: string; // "HH:MM:SS"
          end_time: string | null;
          kind: PlanKind;
          exam_type: ExamType | null;
          subject_key: string | null;
          topic: string;
          subtopic: string;
          question_count: number | null;
          title: string;
          detail: string;
          done_at: string | null;
          created_at: string;
        };
        Insert: {
          student_id: string;
          plan_date: string;
          start_time: string;
          end_time?: string | null;
          kind: PlanKind;
          exam_type?: ExamType | null;
          subject_key?: string | null;
          topic?: string;
          subtopic?: string;
          question_count?: number | null;
          title?: string;
          detail?: string;
          teacher_id?: string;
        };
        Update: {
          start_time?: string;
          end_time?: string | null;
          kind?: PlanKind;
          exam_type?: ExamType | null;
          subject_key?: string | null;
          topic?: string;
          subtopic?: string;
          question_count?: number | null;
          title?: string;
          detail?: string;
          done_at?: string | null;
        };
        Relationships: [
          { foreignKeyName: 'plan_items_student_id_fkey'; columns: ['student_id']; isOneToOne: false; referencedRelation: 'profiles'; referencedColumns: ['id'] },
          { foreignKeyName: 'plan_items_teacher_id_fkey'; columns: ['teacher_id']; isOneToOne: false; referencedRelation: 'profiles'; referencedColumns: ['id'] },
        ];
      };
      exam_subjects: {
        Row: {
          exam_type: ExamType;
          subject_key: string;
          section_key: string;
          name: string;
          question_count: number;
          sort_order: number;
        };
        Insert: never;
        Update: never;
        Relationships: [];
      };
      exam_results: {
        Row: {
          exam_id: string;
          exam_type: ExamType;
          subject_key: string;
          correct: number;
          wrong: number;
          net: number; // Veri tabanında hesaplanır (LGS: D - Y/3, YKS: D - Y/4)
        };
        Insert: never; // save_exam fonksiyonuyla eklenir
        Update: never;
        Relationships: [
          { foreignKeyName: 'exam_results_exam_id_exam_type_fkey'; columns: ['exam_id', 'exam_type']; isOneToOne: false; referencedRelation: 'exams'; referencedColumns: ['id', 'exam_type'] },
        ];
      };
    };
    Views: { [_ in never]: never };
    Functions: {
      add_student_by_email: {
        Args: { p_email: string; p_grade?: string; p_target?: string };
        Returns: string;
      };
      save_exam: {
        Args: {
          p_exam_id: string | null;
          p_student_id: string;
          p_exam_type: ExamType;
          p_name: string;
          p_exam_date: string;
          p_results: { subject_key: string; correct: number; wrong: number }[];
        };
        Returns: string;
      };
      copy_plan_day: {
        Args: { p_student_id: string; p_from: string; p_to: string[]; p_replace?: boolean };
        Returns: number;
      };
    };
    Enums:{ [_ in never]: never };
    CompositeTypes: { [_ in never]: never };
  };
};

export type Tables<T extends keyof Database['public']['Tables']> = Database['public']['Tables'][T]['Row'];

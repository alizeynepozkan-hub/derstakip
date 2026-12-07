/**
 * Supabase veri tabanının TypeScript karşılığı (supabase/migrations/*_init.sql ile birebir).
 * Supabase istemcisi bu tiplerle oluşturulduğu için sorgu sonuçları otomatik tiplenir.
 *
 * Şema değiştiğinde bu dosya güncellenmeli. Supabase CLI kuruluysa otomatik üretilebilir:
 *   npx supabase gen types typescript --project-id <proje-kodu> > src/types/database.ts
 */

export type UserRole = 'teacher' | 'student';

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
          exam_date: string; // "YYYY-MM-DD"
          total_net: number;
        } & Timestamps;
        Insert: { name: string; total_net: number; exam_date?: string; student_id?: string; created_by?: string };
        Update: { name?: string; total_net?: number; exam_date?: string };
        Relationships: [
          { foreignKeyName: 'exams_student_id_fkey'; columns: ['student_id']; isOneToOne: false; referencedRelation: 'profiles'; referencedColumns: ['id'] },
          { foreignKeyName: 'exams_created_by_fkey'; columns: ['created_by']; isOneToOne: false; referencedRelation: 'profiles'; referencedColumns: ['id'] },
        ];
      };
    };
    Views: { [_ in never]: never };
    Functions: {
      add_student_by_email: {
        Args: { p_email: string; p_grade?: string; p_target?: string };
        Returns: string;
      };
    };
    Enums: { [_ in never]: never };
    CompositeTypes: { [_ in never]: never };
  };
};

export type Tables<T extends keyof Database['public']['Tables']> = Database['public']['Tables'][T]['Row'];

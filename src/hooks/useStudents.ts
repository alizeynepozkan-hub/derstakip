/**
 * Öğrenci yönetimi için TanStack Query kancaları (öğretmen tarafı).
 * Ekleme / güncelleme / çıkarma sonrası öğrenci listesi, detay ve pano önbelleği yenilenir.
 */
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { useAuth } from '@/context/AuthContext';
import { addStudentByEmail, getStudentDetail, getStudents, removeStudent, updateStudent, type StudentInput } from '@/services/students';

import { useRefetchOnFocus } from './useDashboard';

export function useStudents() {
  const { user } = useAuth();
  const query = useQuery({
    queryKey: ['students', user?.id],
    queryFn: () => getStudents(user!.id),
    enabled: !!user,
  });
  useRefetchOnFocus(query.refetch);
  return query;
}

export function useStudentDetail(studentId: string | undefined) {
  const { user } = useAuth();
  const query = useQuery({
    queryKey: ['students', user?.id, studentId],
    queryFn: () => getStudentDetail(user!.id, studentId!),
    enabled: !!user && !!studentId,
  });
  useRefetchOnFocus(query.refetch);
  return query;
}

/** Öğrenci verisi değişince ilgili tüm ekranların önbelleğini geçersiz kılar. */
function useInvalidateStudents() {
  const queryClient = useQueryClient();
  return () =>
    Promise.all(
      // Öğrenci çıkarılınca ödevleri ve video ödevleri de silindiği için onların önbelleği de yenilenir.
      ['students', 'dashboard', 'homework', 'videos', 'plans'].map((key) => queryClient.invalidateQueries({ queryKey: [key] })),
    );
}

export function useAddStudent() {
  const invalidate = useInvalidateStudents();
  return useMutation({
    mutationFn: ({ email, ...input }: StudentInput & { email: string }) => addStudentByEmail(email, input),
    onSuccess: invalidate,
  });
}

export function useUpdateStudent() {
  const { user } = useAuth();
  const invalidate = useInvalidateStudents();
  return useMutation({
    mutationFn: ({ studentId, ...input }: StudentInput & { studentId: string }) => updateStudent(user!.id, studentId, input),
    onSuccess: invalidate,
  });
}

export function useRemoveStudent() {
  const { user } = useAuth();
  const invalidate = useInvalidateStudents();
  return useMutation({
    mutationFn: (studentId: string) => removeStudent(user!.id, studentId),
    onSuccess: invalidate,
  });
}

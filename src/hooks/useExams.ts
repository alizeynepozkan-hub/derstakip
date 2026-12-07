/**
 * Deneme sınavları için TanStack Query kancaları.
 * Deneme kaydedilince/silinince deneme listeleri, panolar ve öğrenci detayları yenilenir.
 */
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { useAuth } from '@/context/AuthContext';
import { deleteExam, getExam, getExams, saveExam, type ExamInput } from '@/services/exams';

import { useRefetchOnFocus } from './useDashboard';

/** Öğrencinin denemeleri. studentId verilmezse giriş yapan öğrencinin kendi denemeleri. */
export function useExams(studentId?: string) {
  const { user } = useAuth();
  const id = studentId ?? user?.id;
  const query = useQuery({
    queryKey: ['exams', user?.id, 'list', id],
    queryFn: () => getExams(id!),
    enabled: !!user && !!id,
  });
  useRefetchOnFocus(query.refetch);
  return query;
}

export function useExam(examId: string | undefined) {
  const { user } = useAuth();
  return useQuery({
    queryKey: ['exams', user?.id, 'item', examId],
    queryFn: () => getExam(examId!),
    enabled: !!user && !!examId,
  });
}

function useInvalidateExams() {
  const queryClient = useQueryClient();
  return () => Promise.all(['exams', 'dashboard', 'students'].map((key) => queryClient.invalidateQueries({ queryKey: [key] })));
}

export function useSaveExam() {
  const invalidate = useInvalidateExams();
  return useMutation({ mutationFn: (input: ExamInput) => saveExam(input), onSuccess: invalidate });
}

export function useDeleteExam() {
  const invalidate = useInvalidateExams();
  return useMutation({ mutationFn: (id: string) => deleteExam(id), onSuccess: invalidate });
}

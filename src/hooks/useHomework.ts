/**
 * Ödev modülü için TanStack Query kancaları.
 * Ödev değişince ödev listeleri, panolar ve öğrenci detayları (ödev özeti içerir) yenilenir.
 */
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { useAuth } from '@/context/AuthContext';
import {
  createHomework,
  deleteHomework,
  getHomework,
  getStudentHomework,
  getTeacherHomework,
  updateHomework,
  updateHomeworkProgress,
  type HomeworkInput,
} from '@/services/homework';

import { useRefetchOnFocus } from './useDashboard';

/** Giriş yapan kullanıcının rolüne göre ödev listesi: öğretmende verdikleri, öğrencide aldıkları. */
export function useHomeworkList() {
  const { user } = useAuth();
  const query = useQuery({
    queryKey: ['homework', user?.id, 'list'],
    queryFn: () => (user!.role === 'teacher' ? getTeacherHomework(user!.id) : getStudentHomework(user!.id)),
    enabled: !!user,
  });
  useRefetchOnFocus(query.refetch);
  return query;
}

export function useHomework(id: string | undefined) {
  const { user } = useAuth();
  return useQuery({
    queryKey: ['homework', user?.id, 'item', id],
    queryFn: () => getHomework(id!),
    enabled: !!user && !!id,
  });
}

function useInvalidateHomework() {
  const queryClient = useQueryClient();
  return () =>
    Promise.all(
      ['homework', 'dashboard', 'students'].map((key) => queryClient.invalidateQueries({ queryKey: [key] })),
    );
}

export function useCreateHomework() {
  const invalidate = useInvalidateHomework();
  return useMutation({
    mutationFn: ({ studentIds, ...input }: HomeworkInput & { studentIds: string[] }) => createHomework(studentIds, input),
    onSuccess: invalidate,
  });
}

export function useUpdateHomework() {
  const invalidate = useInvalidateHomework();
  return useMutation({
    mutationFn: ({ id, ...input }: HomeworkInput & { id: string }) => updateHomework(id, input),
    onSuccess: invalidate,
  });
}

export function useDeleteHomework() {
  const invalidate = useInvalidateHomework();
  return useMutation({
    mutationFn: (id: string) => deleteHomework(id),
    onSuccess: invalidate,
  });
}

export function useUpdateHomeworkProgress() {
  const invalidate = useInvalidateHomework();
  return useMutation({
    mutationFn: ({ id, solvedCount, completedAt }: { id: string; solvedCount: number; completedAt: string | null }) =>
      updateHomeworkProgress(id, solvedCount, completedAt),
    onSuccess: invalidate,
  });
}

/**
 * Panolar için TanStack Query kancaları.
 * Veri önbelleğe alınır; ekrana geri dönüldüğünde (odaklanınca) eskiyse otomatik yenilenir.
 */
import { useQuery } from '@tanstack/react-query';
import { useFocusEffect } from 'expo-router';
import { useCallback, useRef } from 'react';

import { useAuth } from '@/context/AuthContext';
import { getStudentDashboard, getTeacherDashboard } from '@/services/dashboard';

/** Ekran tekrar odaklandığında sorguyu yeniler (ilk açılış hariç). */
export function useRefetchOnFocus(refetch: () => unknown) {
  const firstFocus = useRef(true);
  useFocusEffect(
    useCallback(() => {
      if (firstFocus.current) {
        firstFocus.current = false;
        return;
      }
      refetch();
    }, [refetch]),
  );
}

export function useTeacherDashboard() {
  const { user } = useAuth();
  const query = useQuery({
    queryKey: ['dashboard', 'teacher', user?.id],
    queryFn: () => getTeacherDashboard(user!.id),
    enabled: !!user,
  });
  useRefetchOnFocus(query.refetch);
  return query;
}

export function useStudentDashboard() {
  const { user } = useAuth();
  const query = useQuery({
    queryKey: ['dashboard', 'student', user?.id],
    queryFn: () => getStudentDashboard(user!.id),
    enabled: !!user,
  });
  useRefetchOnFocus(query.refetch);
  return query;
}

/** Haftalık rapor kancası (öğretmen). Ekrana her dönüldüğünde güncel veriyle yenilenir. */
import { useQuery } from '@tanstack/react-query';

import { useAuth } from '@/context/AuthContext';
import { getWeeklyReports } from '@/services/reports';

import { useRefetchOnFocus } from './useDashboard';

export function useWeeklyReports(weekStart: string, studentId?: string) {
  const { user } = useAuth();
  const query = useQuery({
    queryKey: ['reports', user?.id, weekStart, studentId ?? 'all'],
    queryFn: () => getWeeklyReports(user!.id, weekStart, studentId),
    enabled: !!user && user.role === 'teacher',
  });
  useRefetchOnFocus(query.refetch);
  return query;
}

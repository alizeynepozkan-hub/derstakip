/**
 * Günlük program için TanStack Query kancaları.
 * Program hafta hafta okunur (Pazartesi–Pazar); gün görünümü haftanın verisinden süzülür,
 * böylece gün değiştirirken bekleme olmaz ve gün şeridinde blok sayıları gösterilir.
 */
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import type { PlanTemplate } from '@/constants/plan';
import { useAuth } from '@/context/AuthContext';
import {
  applyPlanTemplate,
  clearPlanDay,
  copyPlanDay,
  createPlanItem,
  deletePlanItem,
  getPlanItems,
  setPlanItemDone,
  updatePlanItem,
  type PlanItemInput,
} from '@/services/plans';
import { addDays, parseLocalDate, toDateString } from '@/utils/date';

import { useRefetchOnFocus } from './useDashboard';

/** weekStart: Pazartesi ("YYYY-MM-DD"). */
export function usePlanWeek(studentId: string | undefined, weekStart: string) {
  const { user } = useAuth();
  const query = useQuery({
    queryKey: ['plans', user?.id, studentId, weekStart],
    queryFn: () => getPlanItems(studentId!, weekStart, toDateString(addDays(parseLocalDate(weekStart), 6))),
    enabled: !!user && !!studentId,
  });
  useRefetchOnFocus(query.refetch);
  return query;
}

function usePlanMutation<T, R = void>(fn: (input: T) => Promise<R>) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: fn,
    // Kopyalama başka haftalara da yazabildiği için tüm program önbelleği yenilenir.
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['plans'] }),
  });
}

export const useCreatePlanItem = () =>
  usePlanMutation(({ studentId, date, input }: { studentId: string; date: string; input: PlanItemInput }) => createPlanItem(studentId, date, input));

export const useUpdatePlanItem = () => usePlanMutation(({ id, input }: { id: string; input: PlanItemInput }) => updatePlanItem(id, input));

export const useDeletePlanItem = () => usePlanMutation((id: string) => deletePlanItem(id));

export const useClearPlanDay = () => usePlanMutation(({ studentId, date }: { studentId: string; date: string }) => clearPlanDay(studentId, date));

export const useApplyPlanTemplate = () =>
  usePlanMutation(({ studentId, date, template }: { studentId: string; date: string; template: PlanTemplate }) =>
    applyPlanTemplate(studentId, date, template),
  );

export const useCopyPlanDay = () =>
  usePlanMutation(({ studentId, from, to, replace }: { studentId: string; from: string; to: string[]; replace: boolean }) =>
    copyPlanDay(studentId, from, to, replace),
  );

export const useSetPlanItemDone = () => usePlanMutation(({ id, done }: { id: string; done: boolean }) => setPlanItemDone(id, done));

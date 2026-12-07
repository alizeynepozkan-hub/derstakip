/**
 * Ödev listelerinin filtreleme ve sıralama kuralları (öğretmen ve öğrenci ekranları paylaşır).
 */
import type { Homework } from '@/types';

export type HomeworkFilter = 'open' | 'late' | 'completed' | 'all';

export function matchesFilter(hw: Homework, filter: HomeworkFilter): boolean {
  switch (filter) {
    case 'open':
      return hw.status !== 'completed';
    case 'late':
      return hw.status === 'late';
    case 'completed':
      return hw.status === 'completed';
    default:
      return true;
  }
}

/** Bitmemişler teslim tarihine göre (en yakın önce), tamamlananlar en son tamamlanan önce. */
export function sortHomework(list: Homework[]): Homework[] {
  const open = list.filter((h) => h.status !== 'completed').sort((a, b) => a.dueDate.localeCompare(b.dueDate));
  const done = list
    .filter((h) => h.status === 'completed')
    .sort((a, b) => (b.completedAt ?? '').localeCompare(a.completedAt ?? ''));
  return [...open, ...done];
}

export function countByFilter(list: Homework[]): Record<HomeworkFilter, number> {
  return {
    open: list.filter((h) => matchesFilter(h, 'open')).length,
    late: list.filter((h) => matchesFilter(h, 'late')).length,
    completed: list.filter((h) => matchesFilter(h, 'completed')).length,
    all: list.length,
  };
}

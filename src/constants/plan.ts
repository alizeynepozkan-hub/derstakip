/**
 * Günlük program blok türleri ve hazır şablonlar.
 * Renkler öğretmenin kendi plan görsellerindeki renklerle aynı (okul sarı, dinlenme açık mavi...).
 */
import type { Ionicons } from '@expo/vector-icons';

import type { PlanKind } from '@/types';

import { colors } from './theme';

export interface PlanKindMeta {
  label: string;
  icon: keyof typeof Ionicons.glyphMap;
  color: string;
  /** Ders dışı bloklarda başlık boş bırakılırsa gösterilen metin. */
  defaultTitle: string;
  /** Ders ve konu seçilebilir mi? */
  hasSubject: boolean;
  /** Öğrenci "yaptım" diye işaretleyebilir mi? (okul, yemek, dinlenme işaretlenmez) */
  checkable: boolean;
}

export const PLAN_KINDS: Record<PlanKind, PlanKindMeta> = {
  study: { label: 'Ders Çalışma', icon: 'book', color: colors.primary, defaultTitle: 'Ders Çalışma', hasSubject: true, checkable: true },
  review: { label: 'Tekrar', icon: 'refresh', color: colors.subjectTeal, defaultTitle: 'Konu Tekrarı', hasSubject: true, checkable: true },
  exam: { label: 'Deneme', icon: 'document-text', color: colors.subjectIndigo, defaultTitle: 'Deneme Sınavı', hasSubject: true, checkable: true },
  private: { label: 'Özel Ders', icon: 'person', color: colors.subjectPink, defaultTitle: 'Özel Ders', hasSubject: true, checkable: true },
  reading: { label: 'Kitap Okuma', icon: 'library', color: colors.subjectBrown, defaultTitle: 'Kitap Okuma', hasSubject: false, checkable: true },
  school: { label: 'Okul', icon: 'school', color: colors.subjectGold, defaultTitle: 'Okul', hasSubject: false, checkable: false },
  rest: { label: 'Dinlenme', icon: 'cafe', color: colors.restBlue, defaultTitle: 'Dinlenme', hasSubject: false, checkable: false },
  meal: { label: 'Yemek', icon: 'restaurant', color: colors.subjectOrange, defaultTitle: 'Yemek', hasSubject: false, checkable: false },
  other: { label: 'Diğer', icon: 'ellipsis-horizontal-circle', color: colors.subjectSlate, defaultTitle: 'Diğer', hasSubject: false, checkable: true },
};

/** Düzenleyicideki tür sırası. */
export const PLAN_KIND_ORDER: PlanKind[] = ['study', 'review', 'exam', 'private', 'reading', 'school', 'rest', 'meal', 'other'];

export const QUESTION_COUNT_OPTIONS = [10, 20, 30, 40, 50, 60, 80, 100];
export const DURATION_OPTIONS = [10, 20, 30, 40, 60, 90, 120];

export interface PlanTemplateBlock {
  start: string;
  end: string | null;
  kind: PlanKind;
  title: string;
  detail?: string;
}

export interface PlanTemplate {
  key: string;
  label: string;
  description: string;
  blocks: PlanTemplateBlock[];
}

/**
 * Boş bir güne tek dokunuşla eklenen iskelet: okul, geçiş, yemek ve gün sonu.
 * Ders blokları öğretmen tarafından aralara eklenir.
 */
export const PLAN_TEMPLATES: PlanTemplate[] = [
  {
    key: 'weekday',
    label: 'Hafta içi iskeleti',
    description: 'Okul 08:20–15:00, eve geçiş, akşam yemeği ve gün sonu değerlendirmesi',
    blocks: [
      { start: '08:20', end: '15:00', kind: 'school', title: 'Okul' },
      { start: '15:00', end: '15:30', kind: 'rest', title: 'Eve Geçiş + Dinlenme' },
      { start: '18:30', end: '19:30', kind: 'meal', title: 'Akşam Yemeği' },
      { start: '23:00', end: null, kind: 'other', title: 'Gün Sonu Değerlendirmesi' },
    ],
  },
  {
    key: 'weekend',
    label: 'Hafta sonu iskeleti',
    description: 'Kahvaltı, öğle ve akşam yemeği, gün sonu değerlendirmesi',
    blocks: [
      { start: '09:00', end: '10:00', kind: 'meal', title: 'Kahvaltı' },
      { start: '13:00', end: '14:00', kind: 'meal', title: 'Öğle Yemeği + Dinlenme' },
      { start: '19:00', end: '20:00', kind: 'meal', title: 'Akşam Yemeği' },
      { start: '22:30', end: null, kind: 'other', title: 'Gün Sonu Değerlendirmesi' },
    ],
  },
];

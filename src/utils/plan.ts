/**
 * Günlük program yardımcıları: saat metni işlemleri, blok başlığı / alt başlığı / rengi, çakışma kontrolü.
 */
import { PLAN_KINDS } from '@/constants/plan';
import { findCurriculumSubject } from '@/constants/topics';
import type { PlanItem } from '@/types';

/** "15:30" → 930 (dakika). */
export function timeToMinutes(time: string): number {
  const [h, m] = time.split(':').map(Number);
  return h * 60 + m;
}

/** 930 → "15:30" (gün içinde tutulur: 0..23:59). */
export function minutesToTime(minutes: number): string {
  const clamped = Math.max(0, Math.min(23 * 60 + 59, minutes));
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${pad(Math.floor(clamped / 60))}:${pad(clamped % 60)}`;
}

/**
 * Kullanıcının yazdığı saati "HH:mm" yapar: "1530" → "15:30", "9" → "09:00", "9.5" → "09:05", "15.30" → "15:30".
 * Geçersizse null.
 */
export function normalizeTime(input: string): string | null {
  const text = input.trim().replace(/[.,\s]/g, ':');
  let h: number;
  let m: number;
  if (text.includes(':')) {
    const [hs, ms = '0'] = text.split(':');
    if (!/^\d{1,2}$/.test(hs) || !/^\d{1,2}$/.test(ms)) return null;
    h = Number(hs);
    m = Number(ms);
  } else if (/^\d{1,4}$/.test(text)) {
    if (text.length <= 2) {
      h = Number(text);
      m = 0;
    } else {
      h = Number(text.slice(0, text.length - 2));
      m = Number(text.slice(-2));
    }
  } else {
    return null;
  }
  if (h > 23 || m > 59) return null;
  return minutesToTime(h * 60 + m);
}

/** "15:30–16:30" veya bitişsiz "23:20". */
export function formatTimeRange(item: Pick<PlanItem, 'startTime' | 'endTime'>): string {
  return item.endTime ? `${item.startTime}–${item.endTime}` : item.startTime;
}

/** Süre metni: 60 → "1 saat", 90 → "1 sa 30 dk", 40 → "40 dk". */
export function formatMinutes(total: number): string {
  const h = Math.floor(total / 60);
  const m = total % 60;
  if (!h) return `${m} dk`;
  return m ? `${h} sa ${m} dk` : `${h} saat`;
}

export function planItemDuration(item: Pick<PlanItem, 'startTime' | 'endTime'>): number {
  return item.endTime ? timeToMinutes(item.endTime) - timeToMinutes(item.startTime) : 0;
}

export function planSubject(item: Pick<PlanItem, 'examType' | 'subjectKey'>) {
  return item.examType ? findCurriculumSubject(item.examType, item.subjectKey) : undefined;
}

/** Blok rengi: ders seçiliyse dersin rengi, değilse türün rengi. */
export function planItemColor(item: PlanItem): string {
  return planSubject(item)?.color ?? PLAN_KINDS[item.kind].color;
}

/**
 * Bloğun başlığı (plan görselindeki büyük satır):
 * - Ders çalışma: "Matematik Kareköklü İfadeler"
 * - Tekrar / deneme / özel ders: başlık yazıldıysa o, yoksa tür + ders ("Matematik Tekrarı", "Fen Bilimleri Özel Ders")
 * - Diğerleri: yazılan başlık veya türün adı ("Okul", "Dinlenme")
 */
export function planItemTitle(item: PlanItem): string {
  const subject = planSubject(item);
  if (item.kind === 'study') return [subject?.name ?? 'Ders', item.topic].filter(Boolean).join(' ');
  if (item.title.trim()) return item.title.trim();
  const meta = PLAN_KINDS[item.kind];
  if (subject) {
    if (item.kind === 'review') return `${subject.name} Tekrarı`;
    if (item.kind === 'exam') return `${subject.name} Denemesi`;
    if (item.kind === 'private') return `${subject.name} Özel Ders`;
  }
  return meta.defaultTitle;
}

/** Alt satır: alt konu · konu (ders dışı türlerde) · "30 Soru" · açıklama. */
export function planItemSubtitle(item: PlanItem): string {
  const parts: string[] = [];
  if (item.kind !== 'study' && item.topic) parts.push(item.topic);
  if (item.subtopic) parts.push(item.subtopic);
  if (item.questionCount) parts.push(`${item.questionCount} Soru`);
  if (item.detail.trim()) parts.push(item.detail.trim());
  return parts.join(' · ');
}

export function sortPlanItems<T extends Pick<PlanItem, 'startTime' | 'endTime'>>(items: T[]): T[] {
  return [...items].sort((a, b) => a.startTime.localeCompare(b.startTime) || (a.endTime ?? '').localeCompare(b.endTime ?? ''));
}

/**
 * Aynı gündeki başka bir blokla çakışıyor mu? Bitişsiz bloklar tek an (başlangıç dakikası) sayılır.
 * Uç uca bloklar (15:00–15:30 ve 15:30–16:30) çakışma sayılmaz.
 */
export function findOverlap(
  candidate: { startTime: string; endTime: string | null },
  items: PlanItem[],
  ignoreId?: string,
): PlanItem | undefined {
  const a = toRange(candidate);
  return items.find((it) => it.id !== ignoreId && rangesOverlap(a, toRange(it)));
}

type Range = { start: number; end: number | null };

function toRange(item: { startTime: string; endTime: string | null }): Range {
  return { start: timeToMinutes(item.startTime), end: item.endTime ? timeToMinutes(item.endTime) : null };
}

/** Bir an (bitişsiz blok) bir aralığın içinde mi? Aralığın başı dahil, sonu hariç. */
const pointIn = (p: number, r: { start: number; end: number }) => p >= r.start && p < r.end;

function rangesOverlap(a: Range, b: Range): boolean {
  if (a.end === null && b.end === null) return a.start === b.start;
  if (a.end === null) return pointIn(a.start, b as { start: number; end: number });
  if (b.end === null) return pointIn(b.start, a as { start: number; end: number });
  return a.start < b.end && b.start < a.end;
}

/** Günün özeti: toplam ders çalışma süresi (dakika), soru sayısı ve yapılan/işaretlenebilir blok sayısı. */
export function summarizeDay(items: PlanItem[]) {
  let studyMinutes = 0;
  let questions = 0;
  let checkable = 0;
  let done = 0;
  for (const it of items) {
    const meta = PLAN_KINDS[it.kind];
    if (meta.hasSubject || it.kind === 'reading') studyMinutes += planItemDuration(it);
    questions += it.questionCount ?? 0;
    if (meta.checkable) {
      checkable += 1;
      if (it.doneAt) done += 1;
    }
  }
  return { studyMinutes, questions, checkable, done };
}

/**
 * Yeni blok için önerilen başlangıç: bir bloğun bittiği ve hemen ardından boş olan ilk saat
 * (ör. iskelette Okul 08:20–15:00, Eve geçiş 15:00–15:30 → 15:30). Gün boşsa 15:30.
 */
export function suggestNextStart(items: PlanItem[]): string {
  const ranges = items.map(toRange);
  const ends = ranges.flatMap((r) => (r.end === null ? [] : [r.end])).sort((x, y) => x - y);
  const free = ends.find((t) => !ranges.some((r) => r.end !== null && pointIn(t, r as { start: number; end: number })));
  return free === undefined ? '15:30' : minutesToTime(free);
}

/** Önerilen bitiş: başlangıçtan 1 saat sonra, ama sonraki bloğun başlangıcını geçmeden. */
export function suggestEnd(start: string, items: PlanItem[]): string {
  const s = timeToMinutes(start);
  const next = items.map((it) => timeToMinutes(it.startTime)).filter((t) => t > s);
  return minutesToTime(Math.min(s + 60, ...next));
}

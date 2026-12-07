/**
 * Tarih aralığı yardımcıları. Supabase sorgularında "bugün" ve "bu hafta" sınırlarını
 * cihazın yerel saatine göre hesaplar.
 */

/** "YYYY-MM-DD" metnini yerel gece yarısı olarak okur (new Date("2026-12-07") UTC kabul eder, kayma yapar). */
export function parseLocalDate(value: string): Date {
  const [y, m, d] = value.slice(0, 10).split('-').map(Number);
  return new Date(y, m - 1, d);
}

/** Yerel tarihi "YYYY-MM-DD" olarak yazar (toISOString UTC'ye çevirdiği için kullanılmaz). */
export function toDateString(date: Date): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

export function startOfDay(date: Date = new Date()): Date {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate());
}

export function addDays(date: Date, days: number): Date {
  const d = new Date(date);
  d.setDate(d.getDate() + days);
  return d;
}

/** Haftanın başı: Pazartesi 00:00 (Türkiye'de hafta Pazartesi başlar). */
export function startOfWeek(date: Date = new Date()): Date {
  const d = startOfDay(date);
  const diff = (d.getDay() + 6) % 7; // Pazartesi=0 ... Pazar=6
  return addDays(d, -diff);
}

/** "HH:mm" */
export function formatTime(iso: string): string {
  const d = new Date(iso);
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
}

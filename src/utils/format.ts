/**
 * Türkçe tarih, sayı ve metin biçimlendirme yardımcıları.
 * Cihazın Intl desteğine bağımlı kalmamak için ay/gün adları elle tanımlandı.
 */
import { parseLocalDate } from './date';

const MONTHS = ['Ocak', 'Şubat', 'Mart', 'Nisan', 'Mayıs', 'Haziran', 'Temmuz', 'Ağustos', 'Eylül', 'Ekim', 'Kasım', 'Aralık'];
const DAYS = ['Pazar', 'Pazartesi', 'Salı', 'Çarşamba', 'Perşembe', 'Cuma', 'Cumartesi'];

/** "6 Aralık Pazar" biçiminde tarih. */
export function formatLongDate(date: Date = new Date()): string {
  return `${date.getDate()} ${MONTHS[date.getMonth()]} ${DAYS[date.getDay()]}`;
}

/** "6 Ara" biçiminde kısa tarih. */
export function formatShortDate(dateString: string): string {
  const d = parseLocalDate(dateString);
  return `${d.getDate()} ${MONTHS[d.getMonth()].slice(0, 3)}`;
}

/** "15 Aralık 2026" */
export function formatFullDate(dateString: string): string {
  const d = parseLocalDate(dateString);
  return `${d.getDate()} ${MONTHS[d.getMonth()]} ${d.getFullYear()}`;
}

/** Hafta aralığı: "7 – 13 Aralık 2026", "28 Aralık 2026 – 3 Ocak 2027". */
export function formatWeekRange(startDate: string, endDate: string): string {
  const s = parseLocalDate(startDate);
  const e = parseLocalDate(endDate);
  if (s.getFullYear() !== e.getFullYear()) return `${formatFullDate(startDate)} – ${formatFullDate(endDate)}`;
  if (s.getMonth() !== e.getMonth()) return `${s.getDate()} ${MONTHS[s.getMonth()]} – ${formatFullDate(endDate)}`;
  return `${s.getDate()} – ${formatFullDate(endDate)}`;
}

/** Teslim tarihine ("YYYY-MM-DD") göre "Bugün", "Yarın", "3 gün kaldı", "2 gün gecikti" metni. */
export function formatDueLabel(dueDate: string): string {
  const start = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
  const diff = Math.round((start(parseLocalDate(dueDate)) - start(new Date())) / 86_400_000);
  if (diff === 0) return 'Bugün';
  if (diff === 1) return 'Yarın';
  if (diff > 1) return `${diff} gün kaldı`;
  return `${Math.abs(diff)} gün gecikti`;
}

/** Net değerini Türkçe ondalık ayırıcıyla yazar: 92.5 -> "92,5". */
export function formatNet(value: number | null | undefined): string {
  if (value == null) return '—';
  return (Math.round(value * 100) / 100).toString().replace('.', ',');
}

/** Video süresi: 905 -> "15:05", 3723 -> "1:02:03". */
export function formatDuration(seconds: number | null | undefined): string {
  if (seconds == null) return '';
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const s = seconds % 60;
  const pad = (n: number) => String(n).padStart(2, '0');
  return h ? `${h}:${pad(m)}:${pad(s)}` : `${m}:${pad(s)}`;
}

/** Saate göre selamlama. */
export function getGreeting(date: Date = new Date()): string {
  const h = date.getHours();
  if (h < 12) return 'Günaydın';
  if (h < 18) return 'İyi günler';
  return 'İyi akşamlar';
}

/** "Elif Yılmaz" -> "EY" */
export function getInitials(fullName: string): string {
  return fullName
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]!.toLocaleUpperCase('tr-TR'))
    .join('');
}

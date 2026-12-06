/**
 * Türkçe tarih, sayı ve metin biçimlendirme yardımcıları.
 * Cihazın Intl desteğine bağımlı kalmamak için ay/gün adları elle tanımlandı.
 */

const MONTHS = ['Ocak', 'Şubat', 'Mart', 'Nisan', 'Mayıs', 'Haziran', 'Temmuz', 'Ağustos', 'Eylül', 'Ekim', 'Kasım', 'Aralık'];
const DAYS = ['Pazar', 'Pazartesi', 'Salı', 'Çarşamba', 'Perşembe', 'Cuma', 'Cumartesi'];

/** "6 Aralık Pazar" biçiminde tarih. */
export function formatLongDate(date: Date = new Date()): string {
  return `${date.getDate()} ${MONTHS[date.getMonth()]} ${DAYS[date.getDay()]}`;
}

/** "6 Ara" biçiminde kısa tarih. */
export function formatShortDate(iso: string): string {
  const d = new Date(iso);
  return `${d.getDate()} ${MONTHS[d.getMonth()].slice(0, 3)}`;
}

/** Teslim tarihine göre "Bugün", "Yarın", "3 gün kaldı", "2 gün gecikti" metni. */
export function formatDueLabel(iso: string): string {
  const start = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
  const diff = Math.round((start(new Date(iso)) - start(new Date())) / 86_400_000);
  if (diff === 0) return 'Bugün';
  if (diff === 1) return 'Yarın';
  if (diff > 1) return `${diff} gün kaldı`;
  return `${Math.abs(diff)} gün gecikti`;
}

/** Net değerini Türkçe ondalık ayırıcıyla yazar: 92.5 -> "92,5". */
export function formatNet(value: number): string {
  return value.toLocaleString('tr-TR', { maximumFractionDigits: 2 }).replace('.', ',');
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

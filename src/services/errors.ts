/**
 * Supabase'ten gelen İngilizce hata mesajlarını kullanıcıya gösterilecek Türkçe metne çevirir.
 */
const MESSAGES: [RegExp, string][] = [
  [/invalid login credentials/i, 'E-posta veya şifre hatalı.'],
  [/email not confirmed/i, 'E-posta adresin henüz doğrulanmadı. Gelen kutundaki bağlantıya tıkla.'],
  [/user already registered|already been registered/i, 'Bu e-posta ile zaten bir hesap var. Giriş yapmayı dene.'],
  [/password should be at least|weak password/i, 'Şifre çok zayıf. En az 6 karakter kullan.'],
  [/rate limit|too many requests|security purposes/i, 'Çok fazla deneme yapıldı. Biraz bekleyip tekrar dene.'],
  [/invalid email|unable to validate email/i, 'Geçerli bir e-posta adresi girin.'],
  [/signups not allowed|signup is disabled/i, 'Yeni kayıtlar şu an kapalı.'],
  [/network request failed|failed to fetch|fetch failed|networkerror/i, 'Sunucuya ulaşılamadı. İnternet bağlantını kontrol et.'],
  [/jwt expired|invalid jwt|refresh token/i, 'Oturumun sona erdi. Lütfen tekrar giriş yap.'],
];

/**
 * Uygulama, veri tabanında henüz olmayan bir tablo/sütunu sorgularsa (yeni bir migration Supabase'te
 * çalıştırılmamışsa) PostgREST/Postgres bu kodları döndürür.
 */
const SCHEMA_OUTDATED_CODES = ['42703', '42883', 'PGRST200', 'PGRST202', 'PGRST204', 'PGRST205'];
const SCHEMA_OUTDATED_MESSAGE =
  'Veri tabanı güncel değil. supabase/migrations klasöründeki SQL dosyalarını Supabase SQL Editor\'da sırayla çalıştır (README: Supabase kurulumu, adım 2).';

export function toTurkishMessage(error: unknown): string {
  // Supabase hataları her zaman Error sınıfından gelmez; { message, code } nesnesi olabilir.
  const obj = typeof error === 'object' && error !== null ? (error as { message?: unknown; code?: unknown }) : null;
  const raw = typeof error === 'string' ? error : typeof obj?.message === 'string' ? obj.message : '';
  if (typeof obj?.code === 'string' && SCHEMA_OUTDATED_CODES.includes(obj.code)) return SCHEMA_OUTDATED_MESSAGE;
  for (const [pattern, message] of MESSAGES) if (pattern.test(raw)) return message;
  // Veri tabanı fonksiyonlarımız zaten Türkçe hata döndürür (örn. add_student_by_email).
  if (/[çğıöşüÇĞİÖŞÜ]/.test(raw)) return raw;
  return 'Beklenmeyen bir hata oluştu. Lütfen tekrar dene.';
}

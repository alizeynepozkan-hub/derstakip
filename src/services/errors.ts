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

export function toTurkishMessage(error: unknown): string {
  const raw = error instanceof Error ? error.message : typeof error === 'string' ? error : '';
  for (const [pattern, message] of MESSAGES) if (pattern.test(raw)) return message;
  // Veri tabanı fonksiyonlarımız zaten Türkçe hata döndürür (örn. add_student_by_email).
  if (/[çğıöşüÇĞİÖŞÜ]/.test(raw)) return raw;
  return 'Beklenmeyen bir hata oluştu. Lütfen tekrar dene.';
}

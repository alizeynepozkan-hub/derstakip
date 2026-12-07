// =====================================================================
// DersTakip — YouTube playlist okuyucu (Supabase Edge Function, Deno)
//
// Öğretmenin eklediği playlist'in başlığını ve tüm videolarını (başlık, kapak, süre) YouTube Data API v3'ten
// okur. YouTube API anahtarı sadece burada, Supabase'in gizli ortam değişkeninde (YOUTUBE_API_KEY) durur;
// uygulamaya hiçbir zaman gönderilmez.
//
// Kurulum: README > "YouTube video ödevleri kurulumu".
// İstek:  POST { "playlist": "<playlist linki veya kimliği>" }   (Authorization: giriş yapmış öğretmenin oturumu)
// Yanıt:  { "playlist": {...}, "videos": [...] }  veya  { "error": "Türkçe hata mesajı" }
// Tek dosya, dış bağımlılık yok: Supabase panelindeki düzenleyiciye olduğu gibi yapıştırılabilir.
// =====================================================================

const CORS_HEADERS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type, x-retry-count, traceparent, tracestate, baggage',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};

/** Kota koruması: bir playlist'ten en fazla bu kadar video okunur (50'lik sayfalar hâlinde). */
const MAX_VIDEOS = 500;
const YT = 'https://www.googleapis.com/youtube/v3';

function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), { status, headers: { ...CORS_HEADERS, 'Content-Type': 'application/json' } });
}

/** "https://www.youtube.com/playlist?list=PL..." , "...watch?v=x&list=PL..." veya doğrudan "PL..." kabul eder. */
function parsePlaylistId(input: string): string | null {
  const text = input.trim();
  const fromUrl = text.match(/[?&]list=([A-Za-z0-9_-]+)/);
  const id = fromUrl ? fromUrl[1] : text;
  return /^[A-Za-z0-9_-]{10,64}$/.test(id) ? id : null;
}

/** ISO 8601 süre ("PT1H2M3S") -> saniye. */
function parseDuration(iso: string | undefined): number | null {
  const m = iso?.match(/^P(?:(\d+)D)?T?(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?$/);
  if (!m) return null;
  const [, d, h, min, s] = m.map((x) => Number(x ?? 0));
  return d * 86400 + h * 3600 + min * 60 + s;
}

type Thumbs = Record<string, { url: string } | undefined> | undefined;
const bestThumb = (t: Thumbs) => t?.medium?.url ?? t?.high?.url ?? t?.default?.url ?? '';

/** Google'ın hata nedenini (reason) Türkçe, ne yapılacağını söyleyen bir mesaja çevirir. */
function explainYouTubeError(status: number, body: any): string {
  const err = body?.error ?? {};
  const reasons = [
    ...(err.errors ?? []).map((e: any) => e?.reason),
    ...(err.details ?? []).map((d: any) => d?.reason),
  ].filter(Boolean).map(String);
  const has = (...r: string[]) => reasons.some((x) => r.includes(x));
  const googleMessage = String(err.message ?? '').slice(0, 200);

  if (has('quotaExceeded', 'dailyLimitExceeded', 'RATE_LIMIT_EXCEEDED')) {
    return 'YouTube günlük sorgu kotası doldu. Yarın tekrar dene.';
  }
  if (has('keyInvalid', 'API_KEY_INVALID') || (status === 400 && /API key not valid/i.test(googleMessage))) {
    return 'YouTube API anahtarı geçersiz. Supabase > Edge Functions > Secrets içindeki YOUTUBE_API_KEY değerini kontrol et (boşluk veya eksik karakter olmamalı).';
  }
  if (has('accessNotConfigured', 'SERVICE_DISABLED')) {
    return 'Bu API anahtarının bağlı olduğu Google Cloud projesinde "YouTube Data API v3" etkin değil. Anahtarı oluşturduğun projede APIs & Services > Library > YouTube Data API v3 > Enable yap (yeni etkinleştirdiysen 5 dakika bekle).';
  }
  if (has('API_KEY_HTTP_REFERRER_BLOCKED', 'API_KEY_IP_ADDRESS_BLOCKED', 'API_KEY_ANDROID_APP_BLOCKED', 'API_KEY_IOS_APP_BLOCKED')) {
    return 'API anahtarında "Uygulama kısıtlaması" var (web sitesi / IP / Android / iOS). Google Cloud > Credentials > anahtar > Application restrictions = None (Yok) yap ve kaydet. API restrictions bölümünde YouTube Data API v3 seçili kalabilir.';
  }
  if (has('API_KEY_SERVICE_BLOCKED')) {
    return 'API anahtarının "API restrictions" listesinde YouTube Data API v3 yok. Google Cloud > Credentials > anahtar > API restrictions listesine YouTube Data API v3 ekle ve kaydet.';
  }
  if (has('ACCESS_DENIED')) {
    return 'Google bu API anahtarına YouTube izni vermiyor. Büyük ihtimalle anahtar bir hizmet hesabına (service account) bağlı; YouTube bunu desteklemez. Google Cloud > Credentials > Create credentials > API key ile yeni bir anahtar oluştur ("Authenticate API calls through a service account" seçeneğini İŞARETLEME), Supabase Secrets içindeki YOUTUBE_API_KEY değerini yeni anahtarla değiştir.';
  }
  if (has('playlistItemsNotAccessible', 'playlistNotFound') || status === 404) {
    return 'Playlist okunamadı. Playlist "Gizli" olmamalı (Herkese açık veya Liste dışı yap). "Daha sonra izle" ve "Beğenilen videolar" listeleri okunamaz.';
  }
  return `YouTube isteği reddetti (${status}${reasons.length ? ', ' + reasons.join(', ') : ''}): ${googleMessage}`;
}

async function youtube(path: string, params: Record<string, string>, key: string) {
  const url = `${YT}/${path}?${new URLSearchParams({ ...params, key })}`;
  const res = await fetch(url);
  const body = await res.json();
  if (!res.ok) throw new Error(explainYouTubeError(res.status, body));
  return body;
}

/** İsteği yapanın giriş yapmış bir öğretmen olduğunu Supabase Auth ve profiles tablosuyla doğrular. */
async function requireTeacher(req: Request): Promise<string | null> {
  const supabaseUrl = Deno.env.get('SUPABASE_URL');
  const authorization = req.headers.get('Authorization') ?? '';
  const apikey = req.headers.get('apikey') ?? Deno.env.get('SUPABASE_ANON_KEY') ?? '';
  if (!supabaseUrl || !authorization.startsWith('Bearer ')) return 'Giriş yapmalısın.';

  const headers = { Authorization: authorization, apikey };
  const userRes = await fetch(`${supabaseUrl}/auth/v1/user`, { headers });
  if (!userRes.ok) return 'Oturumun geçersiz. Çıkış yapıp tekrar giriş yap.';
  const user = await userRes.json();

  // profiles tablosundaki RLS kuralı kullanıcının kendi profilini okumasına izin verir.
  const profileRes = await fetch(`${supabaseUrl}/rest/v1/profiles?select=role&id=eq.${encodeURIComponent(user.id)}`, { headers });
  const profiles = profileRes.ok ? await profileRes.json() : [];
  if (profiles?.[0]?.role !== 'teacher') return 'Bu işlemi sadece öğretmenler yapabilir.';
  return null;
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: CORS_HEADERS });
  if (req.method !== 'POST') return json({ error: 'Sadece POST isteği kabul edilir.' }, 405);

  try {
    const authError = await requireTeacher(req);
    if (authError) return json({ error: authError }, 401);

    const key = Deno.env.get('YOUTUBE_API_KEY');
    if (!key) {
      return json({ error: 'YouTube API anahtarı tanımlı değil. Supabase > Edge Functions > Secrets bölümüne YOUTUBE_API_KEY ekle.' }, 500);
    }

    const body = await req.json().catch(() => ({}));
    const playlistId = parsePlaylistId(String(body?.playlist ?? ''));
    if (!playlistId) return json({ error: 'Geçerli bir YouTube playlist linki gir (içinde "list=" olan link).' }, 400);

    // 1) Playlist bilgisi
    const info = await youtube('playlists', { part: 'snippet', id: playlistId, maxResults: '1' }, key);
    const playlist = info.items?.[0];
    if (!playlist) {
      return json({ error: 'Playlist bulunamadı. Linki kontrol et; playlist "Gizli" olmamalı (Herkese açık veya Liste dışı olabilir).' }, 404);
    }

    // 2) Playlist'teki videolar (50'şer sayfa)
    const items: { videoId: string; title: string; thumbnailUrl: string; position: number }[] = [];
    let pageToken = '';
    do {
      const page = await youtube(
        'playlistItems',
        { part: 'snippet,contentDetails', playlistId, maxResults: '50', ...(pageToken ? { pageToken } : {}) },
        key,
      );
      for (const it of page.items ?? []) {
        const videoId = it.contentDetails?.videoId;
        const title: string = it.snippet?.title ?? '';
        // Silinmiş veya gizli videolar listede başlıksız/kapaksız gelir; atlanır.
        if (!videoId || title === 'Deleted video' || title === 'Private video') continue;
        items.push({ videoId, title, thumbnailUrl: bestThumb(it.snippet?.thumbnails), position: it.snippet?.position ?? items.length });
      }
      pageToken = page.nextPageToken ?? '';
    } while (pageToken && items.length < MAX_VIDEOS);

    // 3) Süreler (50'şer video)
    const durations = new Map<string, number | null>();
    for (let i = 0; i < items.length; i += 50) {
      const ids = items.slice(i, i + 50).map((v) => v.videoId).join(',');
      const page = await youtube('videos', { part: 'contentDetails', id: ids, maxResults: '50' }, key);
      for (const v of page.items ?? []) durations.set(v.id, parseDuration(v.contentDetails?.duration));
    }

    return json({
      playlist: {
        id: playlistId,
        title: playlist.snippet?.title ?? '',
        channelTitle: playlist.snippet?.channelTitle ?? '',
        thumbnailUrl: bestThumb(playlist.snippet?.thumbnails),
      },
      videos: items.slice(0, MAX_VIDEOS).map((v) => ({ ...v, durationSeconds: durations.get(v.videoId) ?? null })),
      truncated: items.length >= MAX_VIDEOS && !!pageToken,
    });
  } catch (e) {
    return json({ error: e instanceof Error ? e.message : 'Beklenmeyen bir hata oluştu.' }, 502);
  }
});

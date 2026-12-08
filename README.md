# DersTakip

Öğretmen ve öğrenciler için eğitim yönetimi uygulaması (iOS ve Android).
**Teknolojiler:** React Native · Expo SDK 58 · TypeScript · Expo Router · Supabase · TanStack Query

> **Aşama 2 tamamlandı:** Supabase bağlantısı. Gerçek kayıt/giriş, kalıcı oturum, rol bazlı yönlendirme,
> güvenlik kurallarıyla (RLS) korunan veri tabanı ve gerçek veriyle çalışan öğretmen/öğrenci ana sayfaları.

## Supabase kurulumu (bir kerelik, ~5 dakika)

1. **Proje oluştur:** https://supabase.com → giriş yap → **New project**. Bir ad ve veri tabanı şifresi
   belirle, bölge olarak **Central EU (Frankfurt)** seç. Proje hazırlanana kadar 1–2 dakika bekle.
2. **Tabloları kur:** Sol menüden **SQL Editor** → **New query** → aşağıdaki dosyaların her birinin tamamını
   **sırayla** yapıştır → **Run**. Her seferinde "Success. No rows returned" görmelisin.
   1. [`supabase/migrations/20261207000000_init.sql`](supabase/migrations/20261207000000_init.sql): temel şema
   2. [`supabase/migrations/20261208000000_exam_results.sql`](supabase/migrations/20261208000000_exam_results.sql): deneme sistemi (ders bazında sonuçlar)
   3. [`supabase/migrations/20261209000000_video_assignments.sql`](supabase/migrations/20261209000000_video_assignments.sql): YouTube video ödevleri
      (YouTube bağlantısı için ayrıca aşağıdaki "YouTube video ödevleri kurulumu" bölümü)
3. **Bağlantı bilgilerini al:** Üstteki **Connect** düğmesi (veya **Project Settings → API**):
   *Project URL* ve *anon public* anahtarını kopyala.
4. **Uygulamaya yaz:** Proje klasöründe `.env.example` dosyasını `.env.local` adıyla kopyala ve iki değeri yapıştır:
   ```
   EXPO_PUBLIC_SUPABASE_URL=https://xxxxxxxx.supabase.co
   EXPO_PUBLIC_SUPABASE_ANON_KEY=eyJhbGciOi...
   ```
   `.env.local` git'e eklenmez. **service_role** anahtarını asla bu dosyaya yazma.
5. **(İsteğe bağlı, geliştirme için önerilir) E-posta doğrulamasını kapat:** **Authentication → Sign In / Providers → Email**
   altında **Confirm email** seçeneğini kapat. Açık kalırsa kayıttan sonra gelen e-postadaki bağlantıya tıklamak gerekir.
6. Sunucuyu yeniden başlat: `npx expo start --clear`

**Öğrenci ↔ öğretmen bağlantısı:** Öğrenci kendi hesabıyla kayıt olur; öğretmen onu **Öğrenciler → + Ekle**
ekranından kayıtlı e-postasıyla ekler (veri tabanındaki `add_student_by_email` fonksiyonu).

## Aşama 3: Öğrenci Yönetimi (öğretmen)
- **Öğrenciler sekmesi:** öğrenci listesi, ad / e-posta / sınıf / hedefe göre arama, aşağı çekerek yenileme.
- **Öğrenci ekleme:** e-posta + isteğe bağlı sınıf ve hedef (hazır seçenekler veya serbest metin).
  Listede zaten olan öğrenci tekrar eklenmeye çalışılırsa uyarı verilir.
- **Öğrenci detayı:** profil, ödev özeti (tamamlanan / geciken / çözülen soru), deneme net grafiği,
  yaklaşan dersler, son ödevler; sınıf/hedef düzenleme ve öğrenciyi listeden çıkarma (onaylı).
- Ana sayfadaki öğrenci satırları ve "Öğrenci Ekle" hızlı işlemi bu ekranlara bağlandı.
- Listeden çıkarmak, öğretmenin o öğrenciye verdiği **tüm ödevleri kalıcı olarak siler** (onay penceresinde ödev sayısı belirtilir).
  Öğrencinin hesabı, ders kayıtları ve deneme sonuçları silinmez.

## Aşama 4: Ödev ve Soru Takibi
- **Öğretmen → Ödevler sekmesi:** tüm ödevler; Bekleyen / Geciken / Tamamlanan / Tümü filtreleri ve
  ödev, ders veya öğrenci adına göre arama.
- **Ödev verme:** bir veya birden fazla öğrenci seç (her öğrenciye ayrı kayıt açılır), başlık, ders
  (hazır seçenekler), soru sayısı ve teslim tarihi (Bugün / Yarın / 1 hafta sonra veya gün gün ileri-geri).
  Öğrenci detay sayfasındaki "+ Ödev Ver" o öğrenciyi seçili getirir.
- **Ödev düzenleme / silme:** ödeve dokununca açılır. Soru sayısı, öğrencinin çözdüğü sayıdan az yapılamaz.
- **Öğrenci → Ödevlerim sekmesi:** Yapılacak / Geciken / Tamamlanan filtreleri. Ödeve dokununca çözülen soru
  sayısı (−5 / −1 / +1 / +5 veya elle) girilir ve ödev "Tamamladım" ile işaretlenir (geri alınabilir).
- Panolardaki ödev satırları da ilgili ödev sayfasını açar.

## Aşama 5: Deneme Sınavları ve Net Gelişimi (LGS · TYT · AYT)
Veri tabanı: `20261208000000_exam_results.sql` (Supabase'te çalıştırılmalı, bkz. kurulum adım 2).

| Sınav | Dersler (soru sayısı) | Net |
|---|---|---|
| **LGS** (90) | Sözel: Türkçe 20, İnkılap Tarihi 10, Din Kültürü 10, İngilizce 10 · Sayısal: Matematik 20, Fen Bilimleri 20 | Doğru − Yanlış ÷ 3 |
| **TYT** (120) | Türkçe 40 · Sosyal: Tarih 5, Coğrafya 5, Felsefe 5, Din 5 · Temel Matematik 40 · Fen: Fizik 7, Kimya 7, Biyoloji 6 | Doğru − Yanlış ÷ 4 |
| **AYT** (4×40) | TDE-Sosyal-1: Edebiyat 24, Tarih-1 10, Coğrafya-1 6 · Sosyal-2: Tarih-2 11, Coğrafya-2 11, Felsefe Grubu 12, Din 6 · Matematik 40 · Fen: Fizik 14, Kimya 13, Biyoloji 13 | Doğru − Yanlış ÷ 4 |

- **Öğretmen girer:** Deneme Gir (ana sayfa, Raporlar, öğrenci sayfası) → öğrenci, sınav türü, ad, tarih → girilen testler
  (branş denemesinde sadece ilgili test; AYT'de Sayısal / Eşit Ağırlık / Sözel hızlı seçimi, öğrencinin hedefine göre otomatik)
  → her ders için Doğru ve Yanlış. Boş ve net anlık hesaplanır; doğru + yanlış soru sayısını aşarsa satır kırmızı olur.
- **Net veri tabanında hesaplanır** (`exam_results.net` hesaplanan sütun) ve toplam net otomatik güncellenir; uygulama
  hatalı net kaydedemez. Kayıt `save_exam` ile tek işlemde yapılır (yarım kayıt oluşmaz). Ders ve soru sayıları
  `exam_subjects` tablosunda; `src/constants/exams.ts` ile birebir aynıdır.
- **Gelişim:** sınav türü seçimi (türler karıştırılmaz) → Toplam / test (örn. TYT Fen Bilimleri) / tek ders (örn. Türkçe)
  seçimi → net grafiği (son net, öncekine ve ilk denemeye göre değişim, ortalama, en iyi) → ders ders özet → deneme listesi.
- **Öğrenci** aynı gelişim ekranını Denemelerim sekmesinde görür, denemeye dokununca D/Y/B/Net tablosunu açar.
  Deneme sonuçlarını sadece öğretmen girer, düzenler, siler (veri tabanı kuralı).
- Panolardaki net grafiği ve öğretmen panosundaki "ortalama net" sadece aynı türdeki denemeleri kullanır.
- Puan (LGS yerleştirme puanı, YKS puan türleri) hesaplanmaz: resmî puanlar sınav günü ortalama ve standart
  sapmalarına göre hesaplandığı için denemelerden doğru tahmin edilemez. Takip net üzerinden yapılır.

## Aşama 6: YouTube Video Ödevleri
- **Video Kütüphanem** (öğretmen; Ödevler → Video Ödevleri veya öğrenci sayfası): YouTube playlist linki eklenir,
  playlist'in tüm videoları (başlık, kapak, süre) YouTube'dan okunur, aranabilir. Kütüphaneyi **sadece öğretmen görür**.
- **Ödev verme:** videolara dokunarak seç (farklı playlist'lerden de) → **Öğrenciye Ver** → öğrenci(ler), isteğe bağlı not
  ve son izleme tarihi. Aynı video aynı öğrenciye ikinci kez verilmez. Her videonun altında kimlere verildiği yazar.
  (Sürükle-bırak yerine dokunarak seçme kullanıldı: telefonda uzun listelerde sürüklemek zor ve hataya açık.)
- **Öğrenci → Ödevlerim → Videolar:** videoya dokununca YouTube'da (telefonda YouTube uygulamasında) açılır;
  izledikten sonra **İzledim** kutusunu işaretler (geri alınabilir). İzlenmemiş videolar ana sayfada da görünür.
- **Öğretmen takibi:** Ödevler → Video Ödevleri'nde her video için "3/5 öğrenci izledi", öğrenci öğrenci ✓ izledi + tarih,
  izlemedi veya son tarihi geçti. Öğrenci sayfasında o öğrencinin videoları. × ile ödev geri alınır.
- Öğrenci listeden çıkarılınca video ödevleri de silinir.

## Aşama 7: Haftalık Raporlar ve PDF Çıktıları
- **Raporlar → Haftalık Rapor:** hafta seçimi (Pazartesi–Pazar, geçmiş haftalara gidilebilir) ve tüm öğrencilerin haftalık
  özeti: ödev (tamamlanan/toplam, geciken), çözülen soru, izlenen video, deneme neti ve önceki aynı tür denemeye göre değişim.
  **Sınıf Özetini PDF Olarak Al** ile tek sayfalık tablo.
- **Öğrencinin haftalık raporu** (özet satırına veya öğrenci sayfasındaki "Haftalık Rapor / PDF"e dokun): istatistikler,
  ödevler, video ödevleri, denemeler (ders ders D/Y/B/Net), net gelişim grafiği, dersler ve **öğretmen değerlendirmesi** notu.
  **PDF Oluştur ve Paylaş** A4 PDF hazırlar ve paylaşım menüsünü açar (WhatsApp, e-posta, Dosyalar).
  Web'de yazdırma penceresi açılır; Hedef: "PDF olarak kaydet".
- Haftaya dahil olanlar: o hafta verilen, teslim tarihi o hafta olan veya o hafta tamamlanan ödev/video; tarihi o hafta olan
  denemeler; o hafta başlayan dersler. Değerlendirme notu sadece PDF'e yazılır, kaydedilmez.
- Kullanılan paketler: `expo-print` (HTML → PDF), `expo-sharing` (paylaşım menüsü); ikisi de Expo Go'da çalışır.

## Aşama 8: Günlük Program (saat saat çalışma planı)
**Kurulum:** Supabase → SQL Editor'da `supabase/migrations/20261210000000_daily_plans.sql` dosyasını bir kez çalıştır.
- **Program sekmesi (öğretmen):** öğrenci seç → hafta/gün seç (Cumartesi ve Pazar dahil her gün) → **+ Blok**.
  Her blokta: tür (Ders çalışma, Tekrar, Deneme, Özel ders, Kitap okuma, Okul, Dinlenme, Yemek, Diğer), başlangıç–bitiş saati
  ("1530" yazmak yeterli, hızlı süre seçimi), sınav (LGS/TYT/AYT) → ders → konu → alt konu, soru sayısı ve açıklama.
  Çakışan saatler kaydedilmez. Bloğa dokununca düzenlenir / silinir.
- **Boş gün:** "Hafta içi iskeleti" (Okul 08:20–15:00, eve geçiş, yemek, gün sonu) veya "Hafta sonu iskeleti" tek dokunuşla eklenir.
- **Günü kopyala:** hazırlanan gün bu ve sonraki 2 haftanın istenen günlerine kopyalanır (değiştir veya üstüne ekle).
- **PDF:** günlük program (işaretleme kutulu) ve haftalık program. Öğrenci sayfasında "Günlük Program Yap" kısayolu.
- **Öğrenci (Programım):** günü seçer, "şu an" bloğu vurgulanır, bitirdiği görevleri işaretler; öğretmen ✓ olarak görür.
- **Konu kataloğu** `src/constants/topics.ts`: LGS 6 ders / 55 konu / 244 alt konu (MEBİ konu özetleri, veriliş sırası),
  TYT 10 ders, AYT 13 ders (YKS konu takip çizelgesi); TYT Türkçe, Matematik, Geometri, Fizik konularında 2025'te çıkan soru sayısı.

### YouTube video ödevleri kurulumu (bir kerelik, ~10 dakika)
YouTube API anahtarı uygulamaya konmaz; Supabase'te gizli tutulur ve sadece `youtube-playlist` sunucu fonksiyonu kullanır.
1. **Google API anahtarı:** https://console.cloud.google.com → üstten proje seç / **Yeni proje** → **APIs & Services → Library** →
   "YouTube Data API v3" → **Enable** → **APIs & Services → Credentials → Create credentials → API key**
   (**"Authenticate API calls through a service account" seçeneğini işaretleme**: YouTube hizmet hesabını desteklemez,
   "Permission denied on the service / ACCESS_DENIED" hatası verir. Application restrictions: **None**).
   Anahtarı oluşturduktan sonra **Edit API key → API restrictions → Restrict key → YouTube Data API v3** seç, kaydet.
   (Ücretsiz günlük kota yaklaşık 10.000 birim; 50 videoluk bir playlist'i okumak ~3 birim.)
2. **Supabase'e gizli anahtar olarak ekle:** Supabase paneli → **Edge Functions → Secrets** →
   Name: `YOUTUBE_API_KEY`, Value: Google anahtarı → **Save**.
3. **Fonksiyonu oluştur:** **Edge Functions → Deploy a new function → Via Editor** → fonksiyon adı **tam olarak**
   `youtube-playlist` → editördeki örnek kodu silip [`supabase/functions/youtube-playlist/index.ts`](supabase/functions/youtube-playlist/index.ts)
   dosyasının tamamını yapıştır → **Deploy**. (Fonksiyon, isteği yapanın giriş yapmış bir öğretmen olduğunu kendisi doğrular.
   Uygulama "Oturumun geçersiz" / 401 hatası verirse fonksiyonun **Details** sayfasında **Verify JWT with legacy secret**
   seçeneğini kapatıp kaydet.)
4. Veri tabanı: kurulum adım 2'deki 3. dosyayı (`20261209000000_video_assignments.sql`) çalıştır.

## Çalıştırma

```bash
npm install            # bağımlılıkları kur (ilk seferde)
npx expo start         # geliştirme sunucusunu başlat
```

Açılan terminalde:
- **Telefonda:** Expo Go uygulamasıyla QR kodu okut (iOS'ta Kamera, Android'de Expo Go).
- `a` → Android emülatörü, `i` → iOS simülatörü (sadece macOS), `w` → tarayıcı.

Diğer komutlar:

```bash
npm run typecheck      # TypeScript tip kontrolü (tsc --noEmit)
npx expo lint          # ESLint kontrolü
npx expo install <paket>   # yeni paket eklerken her zaman bunu kullan (SDK uyumlu sürüm seçer)
```

**İlk kullanım:** Uygulamada **Kayıt ol** → rolünü (Öğretmen / Öğrenci) seç → hesabını oluştur.
Giriş yaptıktan sonra rolüne göre doğru panel açılır; oturum cihazda saklanır, uygulamayı kapatıp açınca tekrar giriş gerekmez.
`.env.local` yoksa uygulama "Supabase bağlantısı gerekli" ekranını gösterir.

## Klasör yapısı

```
src/
├── app/                          # EXPO ROUTER: buradaki her dosya bir sayfadır
│   ├── _layout.tsx               # Kök düzen: React Query + AuthProvider + rol bazlı erişim (Stack.Protected)
│   ├── index.tsx                 # "/" → giriş durumuna/role göre yönlendirir
│   ├── (auth)/                   # Parantezli grup: URL'de görünmez
│   │   ├── _layout.tsx
│   │   ├── login.tsx             # /login
│   │   └── register.tsx          # /register
│   ├── teacher/                  # Sadece öğretmen erişebilir
│   │   ├── _layout.tsx           # Stack: sekmeler + profil
│   │   ├── profile.tsx           # /teacher/profile
│   │   ├── student-form.tsx      # /teacher/student-form(?id=) → Öğrenci ekle / düzenle (modal)
│   │   ├── student/[id].tsx      # /teacher/student/:id → Öğrenci detayı
│   │   ├── homework-form.tsx     # /teacher/homework-form(?id= | ?studentId=) → Ödev ver / düzenle / sil (modal)
│   │   ├── exam-form.tsx         # /teacher/exam-form(?id= | ?studentId=) → Deneme gir / düzenle / sil (modal)
│   │   ├── exams/[studentId].tsx # /teacher/exams/:studentId → Öğrencinin ders ders net gelişimi
│   │   └── (tabs)/
│   │       ├── _layout.tsx       # Alt sekme çubuğu
│   │       ├── index.tsx         # /teacher           → Ana Sayfa (pano)
│   │       ├── students.tsx      # /teacher/students  → Öğrenci listesi + arama
│   │       ├── schedule.tsx      # /teacher/schedule  → Ders programı (iskelet)
│   │       ├── homework.tsx      # /teacher/homework  → Ödev listesi, filtre, arama
│   │       └── reports.tsx       # /teacher/reports   → Deneme takibi (öğrenci listesi); PDF sonraki aşamada
│   └── student/                  # Sadece öğrenci erişebilir
│       ├── _layout.tsx
│       ├── profile.tsx           # /student/profile
│       ├── homework/[id].tsx     # /student/homework/:id → Çözülen soru girme, tamamlandı işaretleme
│       ├── exams/[id].tsx        # /student/exams/:id → Deneme ayrıntısı (D/Y/B/Net tablosu)
│       └── (tabs)/
│           ├── _layout.tsx
│           ├── index.tsx         # /student           → Ana Sayfa (pano)
│           ├── schedule.tsx      # /student/schedule  (iskelet)
│           ├── homework.tsx      # /student/homework  → Ödevlerim (filtreli liste)
│           ├── exams.tsx         # /student/exams     → Denemelerim: ders ders net gelişimi
│           └── reports.tsx       # /student/reports   (iskelet)
│
├── components/
│   ├── ui/                       # Temel, alandan bağımsız yapı taşları
│   │   ├── Screen.tsx            #   Güvenli alan + kaydırma kabı (her sayfanın dış kabı)
│   │   ├── Card.tsx              #   Beyaz gölgeli kutu (dokunulabilir olabilir)
│   │   ├── Button.tsx            #   primary / secondary / ghost buton
│   │   ├── TextField.tsx         #   Etiketli, hata gösterebilen metin alanı
│   │   ├── StatCard.tsx          #   İkon + değer + açıklama istatistik kartı
│   │   ├── SectionHeader.tsx     #   Bölüm başlığı + "Tümü" bağlantısı
│   │   ├── Avatar.tsx            #   Baş harfli profil rozeti
│   │   ├── Badge.tsx             #   Küçük durum etiketi
│   │   ├── ProgressBar.tsx       #   İlerleme çubuğu
│   │   ├── EmptyState.tsx        #   Boş durum / "yakında" alanı
│   │   └── index.ts              #   Toplu dışa aktarım
│   ├── common/                   # Her iki rolün kullandığı alan bileşenleri
│   │   ├── DashboardHeader.tsx   #   Tarih + selamlama + avatar
│   │   ├── LessonItem.tsx        #   Ders satırı
│   │   ├── HomeworkItem.tsx      #   Ödev satırı (durum + soru ilerlemesi)
│   │   ├── Divider.tsx           #   Liste ayırıcı
│   │   ├── ModulePlaceholder.tsx #   Henüz yapılmamış modül sayfası iskeleti
│   │   ├── ProfileView.tsx       #   Profil + çıkış
│   │   ├── QueryState.tsx        #   Veri yüklenirken / hata olunca gösterilen alan
│   │   ├── InlineEmpty.tsx       #   Kart içi boş durum satırı
│   │   ├── FilterTabs.tsx        #   Liste filtre sekmeleri (sayılı)
│   │   ├── DatePickerField.tsx   #   Kütüphanesiz tarih seçici (hızlı seçenekler + gün gün)
│   │   ├── NumberStepper.tsx     #   −5/−1/+1/+5 sayı ayarlayıcı (çözülen soru)
│   │   └── StatusScreens.tsx     #   Açılış, "Supabase kurulumu gerekli" ve profil hatası ekranları
│   ├── auth/                     # Giriş/kayıt ekranlarına özel
│   │   ├── AuthLayout.tsx        #   Logo + form kartı düzeni
│   │   ├── FormMessage.tsx       #   Form hata / bilgi kutusu
│   │   └── RoleSelector.tsx      #   Öğretmen / Öğrenci seçimi (kayıtta)
│   ├── teacher/                  # Öğretmene özel
│   │   ├── QuickActions.tsx      #   Hızlı işlem butonları
│   │   ├── StudentRow.tsx        #   Öğrenci listesi satırı (dokununca detaya gider)
│   │   └── SuggestionChips.tsx   #   Form alanı için hazır seçenekler (sınıf, hedef)
│   ├── exams/                    # Deneme: gelişim grafiği, ders ders özet, D/Y/B/Net tablosu, ders giriş satırı
│   └── student/                  # Öğrenciye özel
│       ├── WeeklyGoalCard.tsx    #   Haftalık soru hedefi kartı
│       └── NetTrendCard.tsx      #   Deneme net gelişimi (sütun grafik)
│
├── constants/
│   ├── theme.ts                  # Renk, boşluk, köşe, yazı ve gölge tanımları (tasarım sistemi)
│   ├── navigation.tsx            # Sekme çubuğu/başlık ortak ayarları, sekme ikonu üretici
│   └── exams.ts                  # LGS / TYT / AYT testleri, dersleri, soru sayıları (veri tabanıyla aynı)
├── context/
│   └── AuthContext.tsx           # Supabase oturumu + profil (rol); signIn / signUp / signOut
├── lib/
│   ├── supabase.ts               # Tek Supabase istemcisi (.env.local'dan okur)
│   └── secureStorage.ts          # Oturum anahtarlarını şifreli depoda (SecureStore) saklar
├── services/                     # Veri tabanı sorguları — ekranlar Supabase'e doğrudan değil buradan erişir
│   ├── dashboard.ts              #   Öğretmen ve öğrenci ana sayfa verileri
│   ├── students.ts               #   Öğrenci listesi, ekleme, düzenleme, çıkarma, detay
│   ├── homework.ts               #   Ödev listeleri, verme, düzenleme, silme, öğrenci ilerlemesi
│   ├── exams.ts                  #   Denemeler (ders sonuçlarıyla), save_exam ile kaydetme, silme
│   ├── mappers.ts                #   Satır → ekran tipi dönüştürücüleri (ödev, ders)
│   ├── profile.ts                #   Kullanıcı profili
│   └── errors.ts                 #   Supabase hatalarını Türkçeye çevirir
├── hooks/
│   ├── useDashboard.ts           # Ana sayfa verileri için React Query kancaları
│   ├── useStudents.ts            # Öğrenci listesi/detayı ve ekleme/düzenleme/çıkarma kancaları
│   ├── useHomework.ts            # Ödev listesi/tek ödev ve ödev işlemleri kancaları
│   └── useExams.ts               # Deneme listesi/tek deneme, kaydetme ve silme kancaları
├── types/
│   ├── database.ts               # Veri tabanı tabloları (Supabase şemasıyla birebir)
│   └── index.ts                  # Ekranların kullandığı tipler
└── utils/
    ├── format.ts                 # Türkçe tarih/net/selamlama biçimlendirme
    ├── date.ts                   # Bugün / bu hafta aralıkları, yerel tarih işlemleri
    ├── confirm.ts                # Onay penceresi (mobilde Alert, web'de confirm)
    ├── homework.ts               # Ödev filtreleme ve sıralama kuralları
    └── exams.ts                  # Net hesabı, grafik seçimleri (toplam / test / ders)

supabase/
├── migrations/
│   ├── 20261207000000_init.sql          # Tablolar, güvenlik kuralları (RLS), kayıt tetikleyicisi
│   ├── 20261208000000_exam_results.sql  # Deneme türü, ders tanımları, ders bazında sonuçlar, save_exam
│   └── 20261209000000_video_assignments.sql  # Öğretmen playlist'leri ve video ödevleri
├── functions/youtube-playlist/index.ts  # YouTube'dan playlist okuyan sunucu fonksiyonu (API anahtarı burada gizli)
└── tests/                               # Güvenlik ve hesap testleri (yerel veri tabanında çalışır)
```

### Veri tabanı
| Tablo | İçerik | Kim görebilir |
|---|---|---|
| `profiles` | Ad, e-posta, rol | Kendisi; öğretmen kendi öğrencilerini, öğrenci kendi öğretmenlerini |
| `teacher_students` | Öğretmen–öğrenci bağlantısı, sınıf, hedef | İlgili öğretmen ve öğrenci |
| `lessons` | Ders programı | Dersin öğretmeni ve öğrencisi (sadece öğretmen ekler/düzenler) |
| `homework` | Ödev, soru sayısı, çözülen soru | Öğretmen tümünü; öğrenci sadece çözülen soru sayısını günceller |
| `exams` | Deneme: tür (LGS/TYT/AYT), ad, tarih, toplam net (otomatik) | Öğrenci kendininkini görür; sadece öğretmeni girer/düzenler/siler |
| `exam_results` | Ders bazında doğru, yanlış ve net (veri tabanı hesaplar) | `exams` ile aynı |
| `exam_subjects` | Sınavların dersleri ve soru sayıları (sabit) | Giriş yapan herkes okur, kimse değiştiremez |
| `teacher_playlists` | Öğretmenin video kütüphanesindeki YouTube playlist'leri | Sadece sahibi olan öğretmen |
| `video_assignments` | Öğrenciye verilen video, not, son tarih, izlenme zamanı | Öğretmen tümünü; öğrenci kendininkini görür ve sadece "izledim" işaretler |

Kimse kendi rolünü değiştiremez; giriş yapmamış kullanıcı hiçbir veriye erişemez.

### Mimari kararlar
- **Rol bazlı erişim** kök düzende `Stack.Protected` ile yapılır: öğretmen `/student` sayfalarına, öğrenci
  `/teacher` sayfalarına, giriş yapmamış kullanıcı panellere erişemez. Giriş/çıkışta yönlendirme otomatiktir.
- **Sekmeler** `expo-router/js-tabs` ile kurulur (Expo Go'da ve her platformda çalışır).
- **`@/` takma adı** `src/` klasörünü gösterir: `import { Card } from '@/components/ui'`.
- Sayfa dosyaları ince tutulur; görsel parçalar `components/` altında, sorgular `services/` altında,
  renkler sadece `theme.ts` içinde.
- **Güvenlik veri tabanında:** Her kural RLS ile Postgres'te uygulanır; uygulama kodu atlatılsa bile başkasının verisine erişilemez.

## Doğrulama (Aşama 2 — Supabase)
- SQL şeması PostgreSQL 16 üzerinde Supabase `auth` yapısı taklit edilerek kuruldu; 33 güvenlik testi geçti
  (öğrenciler birbirini göremez, öğretmen sadece kendi öğrencilerini görür, rol değiştirilemez, öğrenci ödev başlığını değiştiremez, giriş yapmamış kullanıcı erişemez vb.).
- Arayüz, Supabase API biçiminde yanıt veren sahte bir sunucuya karşı 10 adımda test edildi: yanlış şifre mesajı,
  öğretmen girişi ve gerçek verili pano, sayfa yenilemede oturumun korunması, çıkış, kayıtlı e-posta uyarısı,
  e-posta doğrulama ekranı, öğrencinin boş durum ekranları, `.env.local` yokken kurulum ekranı.
- `tsc`, `expo lint` ve Android/iOS bundle derlemesi hatasız.
- Gerçek bir Supabase projesine karşı test, proje oluşturulduktan sonra yapılacak.

## Doğrulama (Aşama 1)
- `tsc --noEmit` ve `expo lint`: hatasız.
- Android ve iOS için `expo export`: Hermes bundle'ları hatasız derlendi.
- Tarayıcıda iPhone 13 boyutunda 17 adımlı uçtan uca test: giriş doğrulama, öğretmen girişi, 5 sekme,
  hızlı işlem, profil, çıkış, kayıt, öğrenci paneli ve 4 sekme. Konsol hatası yok.
  Ekran görüntüleri: `docs/screenshots/`.

# DersTakip

Öğretmen ve öğrenciler için eğitim yönetimi uygulaması (iOS ve Android).
**Teknolojiler:** React Native · Expo SDK 58 · TypeScript · Expo Router · Supabase · TanStack Query

> **Aşama 2 tamamlandı:** Supabase bağlantısı. Gerçek kayıt/giriş, kalıcı oturum, rol bazlı yönlendirme,
> güvenlik kurallarıyla (RLS) korunan veri tabanı ve gerçek veriyle çalışan öğretmen/öğrenci ana sayfaları.

## Supabase kurulumu (bir kerelik, ~5 dakika)

1. **Proje oluştur:** https://supabase.com → giriş yap → **New project**. Bir ad ve veri tabanı şifresi
   belirle, bölge olarak **Central EU (Frankfurt)** seç. Proje hazırlanana kadar 1–2 dakika bekle.
2. **Tabloları kur:** Sol menüden **SQL Editor** → **New query** →
   [`supabase/migrations/20261207000000_init.sql`](supabase/migrations/20261207000000_init.sql)
   dosyasının tamamını yapıştır → **Run**. "Success. No rows returned" görmelisin.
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

**Öğrenci ↔ öğretmen bağlantısı:** Öğrenci kendi hesabıyla kayıt olur; öğretmen onu e-postasıyla ekler
(veri tabanında `add_student_by_email` fonksiyonu hazır, ekleme ekranı bir sonraki aşamada — Öğrenci Yönetimi).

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
│   │   └── (tabs)/
│   │       ├── _layout.tsx       # Alt sekme çubuğu
│   │       ├── index.tsx         # /teacher           → Ana Sayfa (pano)
│   │       ├── students.tsx      # /teacher/students  → Öğrenci yönetimi (iskelet)
│   │       ├── schedule.tsx      # /teacher/schedule  → Ders programı (iskelet)
│   │       ├── homework.tsx      # /teacher/homework  → Ödev & soru takibi (iskelet)
│   │       └── reports.tsx       # /teacher/reports   → Deneme, rapor, PDF (iskelet)
│   └── student/                  # Sadece öğrenci erişebilir
│       ├── _layout.tsx
│       ├── profile.tsx           # /student/profile
│       └── (tabs)/
│           ├── _layout.tsx
│           ├── index.tsx         # /student           → Ana Sayfa (pano)
│           ├── schedule.tsx      # /student/schedule  (iskelet)
│           ├── homework.tsx      # /student/homework  (iskelet)
│           ├── exams.tsx         # /student/exams     (iskelet)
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
│   │   └── StatusScreens.tsx     #   Açılış, "Supabase kurulumu gerekli" ve profil hatası ekranları
│   ├── auth/                     # Giriş/kayıt ekranlarına özel
│   │   ├── AuthLayout.tsx        #   Logo + form kartı düzeni
│   │   ├── FormMessage.tsx       #   Form hata / bilgi kutusu
│   │   └── RoleSelector.tsx      #   Öğretmen / Öğrenci seçimi (kayıtta)
│   ├── teacher/                  # Öğretmene özel
│   │   ├── QuickActions.tsx      #   Hızlı işlem butonları
│   │   └── StudentRow.tsx        #   Öğrenci listesi satırı
│   └── student/                  # Öğrenciye özel
│       ├── WeeklyGoalCard.tsx    #   Haftalık soru hedefi kartı
│       └── NetTrendCard.tsx      #   Deneme net gelişimi (sütun grafik)
│
├── constants/
│   ├── theme.ts                  # Renk, boşluk, köşe, yazı ve gölge tanımları (tasarım sistemi)
│   └── navigation.tsx            # Sekme çubuğu/başlık ortak ayarları, sekme ikonu üretici
├── context/
│   └── AuthContext.tsx           # Supabase oturumu + profil (rol); signIn / signUp / signOut
├── lib/
│   ├── supabase.ts               # Tek Supabase istemcisi (.env.local'dan okur)
│   └── secureStorage.ts          # Oturum anahtarlarını şifreli depoda (SecureStore) saklar
├── services/                     # Veri tabanı sorguları — ekranlar Supabase'e doğrudan değil buradan erişir
│   ├── dashboard.ts              #   Öğretmen ve öğrenci ana sayfa verileri
│   ├── profile.ts                #   Kullanıcı profili
│   └── errors.ts                 #   Supabase hatalarını Türkçeye çevirir
├── hooks/
│   └── useDashboard.ts           # Ana sayfa verileri için React Query kancaları
├── types/
│   ├── database.ts               # Veri tabanı tabloları (Supabase şemasıyla birebir)
│   └── index.ts                  # Ekranların kullandığı tipler
└── utils/
    ├── format.ts                 # Türkçe tarih/net/selamlama biçimlendirme
    └── date.ts                   # Bugün / bu hafta aralıkları, yerel tarih işlemleri

supabase/
└── migrations/
    └── 20261207000000_init.sql   # Tablolar, güvenlik kuralları (RLS), kayıt tetikleyicisi
```

### Veri tabanı
| Tablo | İçerik | Kim görebilir |
|---|---|---|
| `profiles` | Ad, e-posta, rol | Kendisi; öğretmen kendi öğrencilerini, öğrenci kendi öğretmenlerini |
| `teacher_students` | Öğretmen–öğrenci bağlantısı, sınıf, hedef | İlgili öğretmen ve öğrenci |
| `lessons` | Ders programı | Dersin öğretmeni ve öğrencisi (sadece öğretmen ekler/düzenler) |
| `homework` | Ödev, soru sayısı, çözülen soru | Öğretmen tümünü; öğrenci sadece çözülen soru sayısını günceller |
| `exams` | Deneme sınavı toplam neti | Öğrenci kendi; öğretmen öğrencilerinin |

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

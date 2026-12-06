# DersTakip

Öğretmen ve öğrenciler için eğitim yönetimi uygulaması (iOS ve Android).
**Teknolojiler:** React Native · Expo SDK 58 · TypeScript · Expo Router · (sonraki aşamada) Supabase

> **Aşama 1 tamamlandı:** Proje iskeleti, rol bazlı yönlendirme, giriş/kayıt ekranları ve
> öğretmen ile öğrenci ana sayfaları hazır. Veriler henüz sahte (`src/data/mock.ts`), veri tabanı bağlantısı yok.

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

**Deneme girişi:** Herhangi bir geçerli e-posta + en az 6 karakterli şifre yeterli.
"Öğretmen" seçilirse öğretmen paneli, "Öğrenci" seçilirse öğrenci paneli açılır.
Oturum bellekte tutulur; uygulama yeniden yüklenince çıkış yapılmış olur (Supabase aşamasında kalıcı olacak).

## Klasör yapısı

```
src/
├── app/                          # EXPO ROUTER: buradaki her dosya bir sayfadır
│   ├── _layout.tsx               # Kök düzen: AuthProvider + rol bazlı erişim (Stack.Protected)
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
│   │   └── ProfileView.tsx       #   Profil + çıkış
│   ├── auth/                     # Giriş/kayıt ekranlarına özel
│   │   ├── AuthLayout.tsx        #   Logo + form kartı düzeni
│   │   └── RoleSelector.tsx      #   Öğretmen / Öğrenci seçimi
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
│   └── AuthContext.tsx           # Oturum durumu (şimdilik sahte; Supabase'e hazır arayüz)
├── data/
│   └── mock.ts                   # Geçici örnek veriler
├── types/
│   └── index.ts                  # User, Student, Lesson, Homework, ExamResult tipleri
└── utils/
    └── format.ts                 # Türkçe tarih/net/selamlama biçimlendirme
```

### Mimari kararlar
- **Rol bazlı erişim** kök düzende `Stack.Protected` ile yapılır: öğretmen `/student` sayfalarına, öğrenci
  `/teacher` sayfalarına, giriş yapmamış kullanıcı panellere erişemez. Giriş/çıkışta yönlendirme otomatiktir.
- **Sekmeler** `expo-router/js-tabs` ile kurulur (Expo Go'da ve her platformda çalışır).
- **`@/` takma adı** `src/` klasörünü gösterir: `import { Card } from '@/components/ui'`.
- Sayfa dosyaları ince tutulur; görsel parçalar `components/` altında, veri `data/` altında
  (Supabase aşamasında `services/` ile değişecek), renkler sadece `theme.ts` içinde.

## Doğrulama (Aşama 1)
- `tsc --noEmit` ve `expo lint`: hatasız.
- Android ve iOS için `expo export`: Hermes bundle'ları hatasız derlendi.
- Tarayıcıda iPhone 13 boyutunda 17 adımlı uçtan uca test: giriş doğrulama, öğretmen girişi, 5 sekme,
  hızlı işlem, profil, çıkış, kayıt, öğrenci paneli ve 4 sekme. Konsol hatası yok.
  Ekran görüntüleri: `docs/screenshots/`.

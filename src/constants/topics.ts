/**
 * LGS · TYT · AYT KONU KATALOĞU — günlük program hazırlarken ders ve konu seçimi için.
 * Konular, öğrenciye verilme (çalışma) SIRASIYLA listelenir.
 *
 * Kaynaklar (öğretmenin dosyaları):
 * - LGS konuları ve sırası: "ders planı/lgs-konulari.jpg", "2027 LGS Konuları Eğitim Posteri.png",
 *   "11.2023-LGS-Konulari.pdf" (üçü de aynı sıra).
 * - LGS alt konuları: "LGS MEBİ KONU ÖZETLERİ" klasöründeki 6 PDF'in başlıkları (MEB MEBİ konu özetleri).
 *   Türkçe Sözcükte Anlam / Cümle Çeşitleri / Metin Türleri ve İnkılap dış politika alt başlıklarının bir kısmı
 *   8. sınıf öğretim programından tamamlandı.
 * - TYT ve AYT konuları: "YKS-KONU-TAKİP-ÇİZELGESİ.xlsx" (TYT, Sayısal ve Sözel sayfaları; yazım hataları düzeltildi).
 *   AYT listelerinde sadece AYT'ye özgü konular var (dosyada tekrar eden TYT konuları çıkarıldı). AYT Edebiyat, Tarih,
 *   Coğrafya, Felsefe, Mantık, Psikoloji, Din dosyadaki gibidir; AYT Matematik, Geometri, Fizik, Kimya, Biyoloji
 *   dosyadaki listelerden alınıp 11–12. sınıf öğretim programı ünitelerine göre tamamlandı.
 *   AYT Sosyoloji dosyada yok; MEB Sosyoloji öğretim programı ünitelerinden eklendi.
 * - Çıkmış soru sayıları (freq): "TYT AYT 2027" klasöründeki 2015–2025 TYT soru dağılımı tabloları
 *   (Türkçe, Matematik, Geometri, Fizik). last = 2025 sınavı, avg = yıllık ortalama
 *   (Fizik için 7 soruluk dönem olan 2018–2025 ortalaması). Tablo kategorisi konuyla birebir eşleşmiyorsa freq yoktur.
 */
import type { ExamType } from '@/constants/exams';

import { colors } from './theme';

export interface Topic {
  name: string;
  subtopics?: string[];
  /** TYT'de çıkmış soru sayısı: son sınav (2025) ve yıllık ortalama. */
  freq?: { last: number; avg: number };
}

export interface CurriculumSubject {
  key: string;
  name: string;
  emoji: string;
  color: string;
  topics: Topic[];
  note?: string;
}

const t = (name: string, subtopics?: string[], freq?: [number, number]): Topic => ({
  name,
  ...(subtopics?.length ? { subtopics } : {}),
  ...(freq ? { freq: { last: freq[0], avg: freq[1] } } : {}),
});
const list = (...names: string[]) => names.map((n) => t(n));

// =====================================================================
// LGS (8. sınıf) — öğretmenin verdiği sıra
// =====================================================================
const LGS: CurriculumSubject[] = [
  {
    key: 'turkce',
    name: 'Türkçe',
    emoji: '📖',
    color: colors.subjectRed,
    topics: [
      t('Fiilimsiler', ['Fiilimsilerin özellikleri', 'İsim-fiil', 'Sıfat-fiil (adlaşmış sıfat-fiil)', 'Zarf-fiil']),
      t('Cümlenin Öğeleri', ['Yüklem', 'Özne (gerçek, sözde, gizli özne)', 'Nesne (belirtili, belirtisiz)', 'Yer tamlayıcısı', 'Zarf tamlayıcısı', 'Ara söz']),
      t('Fiil Çatısı', ['Öznesine göre: etken ve edilgen fiiller', 'Nesnesine göre: geçişli ve geçişsiz fiiller']),
      t('Sözcükte Anlam', ['Çok anlamlılık (gerçek, yan, mecaz, terim anlam)', 'Eş, zıt ve eş sesli sözcükler', 'Somut ve soyut anlam', 'Sözcükler arası anlam ilişkileri']),
      t('Cümlede Anlam', ['Neden-sonuç, amaç-sonuç, koşul-sonuç', 'Karşılaştırma ve öznel-nesnel yargı', 'Geçiş ve bağlantı ifadeleri', 'İki cümle birleştirme', 'Kesin çıkarılacak yargı']),
      t('Deyimler ve Atasözü', ['Deyimler', 'Atasözleri', 'Özdeyişler']),
      t('Cümle Çeşitleri', ['Yüklemine göre (isim / fiil cümlesi)', 'Öge dizilişine göre (kurallı / devrik / eksiltili)', 'Anlamına göre (olumlu, olumsuz, soru, ünlem)', 'Yapısına göre (basit, birleşik, sıralı, bağlı)']),
      t('Yazım Kuralları', ['Büyük harflerin kullanıldığı yerler', 'Sayıların yazımı', 'Bazı bağlaç ve eklerin yazımı (de, ki, mi)', 'Kısaltmaların yazımı', 'Birleşik kelimeler', 'Yazımı karıştırılan sözcükler']),
      t('Paragraf', ['Başlık ve konu', 'Ana fikir ve yardımcı fikir', 'Hikâye unsurları, anlatıcı ve anlatım teknikleri', 'Düşünceyi geliştirme yolları', 'Anlatım özellikleri', 'Paragrafta yapı (cümle ekleme, akışı bozan cümle, ikiye bölme)', 'Metin karşılaştırma']),
      t('Sözel Muhakeme / Görsel Okuma', ['Sözel mantık', 'Görsel yorumlama', 'Tablo okuma', 'Grafik okuma']),
      t('Noktalama İşaretleri', ['Nokta, virgül, noktalı virgül, iki nokta', 'Üç nokta, soru işareti, ünlem, kesme işareti', 'Tırnak, yay ayraç, kısa ve uzun çizgi, eğik çizgi']),
      t('Anlatım Bozuklukları', ['Anlamsal bozukluklar (gereksiz sözcük, yanlış sözcük, çelişki)', 'Yapısal bozukluklar (öge ve ek eksikliği / yanlışlığı)']),
      t('Söz Sanatları', ['Benzetme', 'Kişileştirme', 'Konuşturma', 'Abartma', 'Karşıtlık']),
      t('Metin Türleri', ['Deneme', 'Makale', 'Fıkra (köşe yazısı)', 'Destan', 'Öykü ve roman', 'Anı, biyografi, gezi yazısı']),
    ],
  },
  {
    key: 'matematik',
    name: 'Matematik',
    emoji: '🧮',
    color: colors.subjectBlue,
    topics: [
      t('Çarpanlar ve Katlar', ['Pozitif tam sayıların çarpanları', 'Asal çarpanlar', 'EBOB', 'EKOK', 'Aralarında asal sayılar', 'EBOB-EKOK problemleri']),
      t('Üslü İfadeler', ['Tam sayıların tam sayı kuvvetleri', 'Üslü ifadelerle işlemler', 'Ondalık gösterimlerin üslü gösterimi', 'Bilimsel gösterim']),
      t('Kareköklü İfadeler', ['Tam kare sayılar ve karekök', 'Karekökün hangi iki doğal sayı arasında olduğu', 'Kareköklü ifadelerde çarpma ve bölme', 'Kareköklü ifadelerde toplama ve çıkarma', 'Kareköklü ifadeyi doğal sayı yapan çarpanlar', 'Ondalık gösterimlerin karekökü', 'Gerçek sayılar']),
      t('Veri Analizi', ['Çizgi ve sütun grafikleri', 'Daire grafiği', 'Grafikleri yorumlama ve dönüştürme']),
      t('Basit Olayların Olma Olasılığı', ['Olası durumlar', '"Daha fazla", "eşit", "daha az" olasılık', 'Eşit şansa sahip olaylar', 'Olasılık değeri hesaplama']),
      t('Cebirsel İfadeler ve Özdeşlikler', ['Cebirsel ifadelerde çarpma', 'Özdeşlikler (tam kare, iki kare farkı)', 'Çarpanlara ayırma']),
      t('Doğrusal Denklemler', ['Birinci dereceden bir bilinmeyenli denklemler', 'Koordinat sistemi ve sıralı ikililer', 'Doğrusal ilişkiler', 'Doğrusal denklem grafikleri', 'Doğrunun eğimi', 'Gerçek hayat problemleri']),
      t('Eşitsizlikler', ['Eşitsizliklerin sayı doğrusunda gösterimi', 'Birinci dereceden bir bilinmeyenli eşitsizlikler']),
      t('Üçgenler', ['Yardımcı elemanlar (kenarortay, açıortay, yükseklik)', 'Üçgen eşitsizliği', 'Kenar-açı ilişkileri', 'Üçgen çizimi', 'Pisagor bağıntısı']),
      t('Eşlik ve Benzerlik', ['Eşlik', 'Benzerlik', 'Benzerlik oranı']),
      t('Dönüşüm Geometrisi', ['Öteleme', 'Yansıma', 'Ardışık öteleme ve yansıma']),
      t('Geometrik Cisimler', ['Dik prizmalar', 'Dik dairesel silindir (yüzey alanı, hacim)', 'Dik piramit', 'Dik dairesel koni']),
    ],
  },
  {
    key: 'fen',
    name: 'Fen Bilimleri',
    emoji: '🧪',
    color: colors.subjectGreen,
    topics: [
      t('Mevsimler ve İklim', ['Mevsimlerin oluşumu (eksen eğikliği, dolanma)', 'Gün dönümleri ve ekinokslar', 'Birim yüzeye düşen enerji', 'İklim ve hava olayları', 'Yağış türleri', 'Basınç alanları ve rüzgâr', 'Küresel iklim değişikliği']),
      t('DNA ve Genetik Kod', ['DNA\'nın yapısı ve görevleri, nükleotid', 'DNA\'nın kendini eşlemesi', 'Kalıtım ve temel kavramlar', 'Tek karakter çaprazlamaları', 'Cinsiyet kromozomu ve akraba evliliği', 'Mutasyon ve modifikasyon', 'Adaptasyon ve doğal seçilim', 'Biyoteknoloji ve genetik mühendisliği']),
      t('Basınç', ['Katı basıncı', 'Sıvı basıncı', 'Pascal prensibi', 'Açık hava (atmosfer) basıncı', 'Günlük hayatta basınç uygulamaları']),
      t('Madde ve Endüstri', ['Periyodik sistem', 'Metaller, yarı metaller, ametaller', 'Fiziksel ve kimyasal değişimler', 'Kimyasal tepkimeler', 'Asitler ve bazlar', 'Maddenin ısı ile etkileşimi', 'Türkiye\'de kimya endüstrisi']),
      t('Basit Makineler', ['Makaralar', 'Eğik düzlem', 'Kaldıraç', 'Çıkrık', 'Kasnaklar ve dişli çarklar', 'Bileşik makineler']),
      t('Enerji Dönüşümleri ve Çevre Bilimi', ['Besin zinciri ve enerji akışı', 'Ekoloji piramidi', 'Fotosentez', 'Solunum', 'Madde döngüleri', 'Çevre sorunları ve sürdürülebilir kalkınma']),
      t('Elektrik Yükleri ve Elektrik Enerjisi', ['Elektrik yükleri ve elektriklenme', 'Elektrik yüklü cisimler', 'Elektroskop ve topraklama', 'Elektrik enerjisinin dönüşümü']),
    ],
  },
  {
    key: 'inkilap',
    name: 'İnkılap Tarihi',
    emoji: '🏛️',
    color: colors.subjectOrange,
    topics: [
      t('Bir Kahraman Doğuyor', ['Avrupa\'daki gelişmeler ve Osmanlı (Fransız İhtilali, Sanayi İnkılabı)', 'Tanzimat, Meşrutiyet ve fikir akımları', 'Mustafa Kemal\'in çocukluğu ve öğrenim hayatı', 'Fikir hayatını etkileyen kişi ve olaylar', 'Askerlik hayatı (Trablusgarp, Balkan Savaşları)']),
      t('Milli Uyanış: Bağımsızlık Yolunda Atılan Adımlar', ['I. Dünya Savaşı ve Osmanlı cepheleri', 'Mondros Ateşkes Antlaşması ve işgaller', 'Kuvâ-yı Millîye ve cemiyetler', 'Samsun\'a çıkış, Havza ve Amasya Genelgeleri', 'Erzurum ve Sivas Kongreleri', 'Amasya Görüşmeleri, Temsil Heyeti\'nin Ankara\'ya gelişi', 'Misakımillî ve TBMM\'nin açılışı', 'TBMM\'ye karşı ayaklanmalar', 'Sevr Antlaşması']),
      t('Milli Bir Destan: Ya İstiklal Ya Ölüm', ['Doğu ve Güney cepheleri', 'Batı Cephesi: I. ve II. İnönü', 'Londra Konferansı, Moskova ve Türk-Afgan antlaşmaları', 'Kütahya-Eskişehir, Maarif Kongresi', 'Tekâlif-i Millîye emirleri', 'Sakarya Meydan Muharebesi', 'Büyük Taarruz ve Mudanya Ateşkesi', 'Lozan Barış Antlaşması', 'Millî Mücadele\'nin sanat ve edebiyata yansımaları']),
      t('Atatürkçülük ve Çağdaşlaşan Türkiye', ['Atatürk ilkeleri', 'Siyasal alanda inkılaplar', 'Hukuk alanında inkılaplar', 'Eğitim ve kültür alanında inkılaplar', 'Toplumsal alanda inkılaplar', 'Ekonomi ve sağlık alanında gelişmeler', 'Cumhuriyetin kazanımları ve Atatürk\'ün hedefleri']),
      t('Demokratikleşme Çabaları', ['Çok partili hayata geçiş denemeleri', 'Mustafa Kemal\'e suikast girişimi', 'Cumhuriyete yönelik tehditler']),
      t('Atatürk Dönemi Türk Dış Politikası', ['Dış politikanın temel ilke ve amaçları', 'Dış politikada gelişmeler (Musul, Balkan Antantı, Sadabat, Montrö)', 'Hatay\'ın Türkiye\'ye katılması']),
      t('Atatürk\'ün Ölümü ve Sonrası', ['Atatürk\'ün ölümü ve yansımaları', 'Atatürk\'ün eserleri', 'II. Dünya Savaşı ve denge siyaseti', 'Çok partili siyasi hayata geçiş']),
    ],
  },
  {
    key: 'din',
    name: 'Din Kültürü',
    emoji: '🕌',
    color: colors.subjectTeal,
    topics: [
      t('Kader İnancı', ['Kader ve kaza', 'Evrendeki yasalar (sünnetullah)', 'İnsanın iradesi ve kader', 'Kaderle ilgili kavramlar (ömür-ecel, rızık, tevekkül)', 'Bir peygamber: Hz. Musa', 'Ayetelkürsi ve anlamı']),
      t('Zekât ve Sadaka', ['Paylaşma ve yardımlaşma', 'Zekât (kimler verir, kimlere verilir, nisap)', 'Sadaka', 'Zekât ve sadakanın faydaları', 'Bir peygamber: Hz. Şuayb', 'Maun Suresi ve anlamı']),
      t('Din ve Hayat', ['Din, birey ve toplum', 'Dinin temel gayesi (can, nesil, akıl, mal, din)', 'Bir peygamber: Hz. Yusuf', 'Asr Suresi ve anlamı']),
      t('Hz. Muhammed\'in Örnekliği', ['Doğruluğu ve güvenilirliği', 'Merhameti ve affediciliği', 'İstişareye önem vermesi', 'Cesareti ve kararlılığı', 'Hakkı gözetmesi ve insanlara değer vermesi', 'Kureyş Suresi ve anlamı']),
      t('Kur\'an-ı Kerim ve Özellikleri', ['İslam\'ın temel kaynakları: Kur\'an ve Sünnet', 'Kur\'an\'ın ana konuları', 'Kur\'an\'ın temel özellikleri', 'Bir peygamber: Hz. Nuh']),
    ],
  },
  {
    key: 'ingilizce',
    name: 'İngilizce',
    emoji: '🔤',
    color: colors.subjectPurple,
    topics: [
      t('Friendship', ['Making suggestions and offers', 'Accepting and refusing', 'Apologising, giving explanations and reasons', 'Describing people']),
      t('Teen Life', ['Expressing likes and dislikes', 'Expressing preferences', 'Stating personal opinions']),
      t('In The Kitchen', ['Describing simple processes', 'Expressing preferences']),
      t('On The Phone', ['Following phone conversations', 'Stating decisions taken at the time of speaking']),
      t('The Internet', ['Accepting and refusing', 'Making excuses']),
      t('Adventures', ['Giving explanations and reasons', 'Making comparisons']),
      t('Tourism', ['Describing places', 'Expressing preferences', 'Talking about experiences (Present Perfect)']),
      t('Chores', ['Expressing likes and dislikes', 'Expressing obligation', 'Expressing responsibilities']),
      t('Science', ['Describing actions happening currently (Present Continuous)', 'Talking about past events']),
      t('Natural Forces', ['Making simple predictions about the future']),
    ],
  },
];

// =====================================================================
// TYT
// =====================================================================
const TYT: CurriculumSubject[] = [
  {
    key: 'turkce',
    name: 'Türkçe',
    emoji: '📖',
    color: colors.subjectRed,
    note: 'Dil bilgisi soruları (sözcük yapısı, sözcük türleri, fiiller, ögeler, cümle türleri) TYT\'de toplam yılda ortalama 2,5 soru.',
    topics: [
      t('Sözcükte Anlam', undefined, [4, 3.4]),
      t('Cümlede Anlam', undefined, [3, 4.9]),
      t('Paragrafta Anlam', undefined, [26, 24.5]),
      t('Anlatım Biçimleri'),
      t('Ses Bilgisi', undefined, [0, 1]),
      t('Yazım Kuralları', undefined, [2, 1.8]),
      t('Noktalama İşaretleri', undefined, [2, 1.5]),
      t('Sözcükte Yapı'),
      t('Sözcük Türleri'),
      t('Edat, Bağlaç, Ünlem'),
      t('Fiiller'),
      t('Ek Fiil'),
      t('Fiilde Çatı'),
      t('Fiilimsi'),
      t('Cümlenin Ögeleri'),
      t('Cümle Türleri'),
      t('Anlatım Bozuklukları', undefined, [0, 0.4]),
    ],
  },
  {
    key: 'matematik',
    name: 'Matematik',
    emoji: '🧮',
    color: colors.subjectBlue,
    note: 'Problemler TYT Matematiğin en büyük konusu: yılda 10–13 soru (2025: 12).',
    topics: [
      t('Temel Kavramlar ve Sayılar', undefined, [3, 2.5]),
      t('Sayı Basamakları', undefined, [1, 1.5]),
      t('Bölme ve Bölünebilme', undefined, [1, 0.7]),
      t('OBEB-OKEK', undefined, [0, 0.3]),
      t('Rasyonel Sayılar', undefined, [1, 1.3]),
      t('Basit Eşitsizlikler', undefined, [1, 1.1]),
      t('Mutlak Değer', undefined, [1, 1.1]),
      t('Üslü Sayılar', undefined, [1, 1.2]),
      t('Köklü Sayılar', undefined, [1, 1.3]),
      t('Çarpanlara Ayırma', undefined, [0, 0.3]),
      t('Oran Orantı', undefined, [1, 0.6]),
      t('Denklem Çözme', undefined, [1, 0.9]),
      t('Problemler', ['Sayı problemleri', 'Kesir problemleri', 'Yaş problemleri', 'İşçi ve havuz problemleri', 'Hareket problemleri', 'Yüzde, kâr-zarar problemleri', 'Karışım problemleri', 'Grafik ve tablo problemleri'], [12, 11.5]),
      t('Kümeler ve Kartezyen Çarpım', undefined, [1, 1.3]),
      t('Mantık', undefined, [1, 0.6]),
      t('Fonksiyonlar', undefined, [1, 1.3]),
      t('Permütasyon ve Kombinasyon', undefined, [1, 1]),
      t('Binom'),
      t('Olasılık', undefined, [1, 1]),
      t('Veri ve İstatistik', undefined, [1, 0.7]),
      t('2. Dereceden Denklemler'),
      t('Karmaşık Sayılar'),
      t('Parabol'),
      t('Polinomlar', undefined, [0, 0.2]),
    ],
  },
  {
    key: 'geometri',
    name: 'Geometri',
    emoji: '📐',
    color: colors.subjectIndigo,
    topics: [
      t('Doğruda ve Üçgende Açılar', undefined, [4, 3]),
      t('Dik ve Özel Üçgenler'),
      t('Dik Üçgende Trigonometrik Bağıntılar'),
      t('İkizkenar ve Eşkenar Üçgen'),
      t('Üçgende Alanlar'),
      t('Üçgende Açıortay Bağıntıları'),
      t('Üçgende Kenarortay Bağıntıları'),
      t('Üçgende Eşlik ve Benzerlik'),
      t('Üçgende Açı-Kenar Bağıntıları'),
      t('Çokgenler', undefined, [1, 1]),
      t('Dörtgenler'),
      t('Yamuk', undefined, [1, 0.6]),
      t('Paralelkenar'),
      t('Eşkenar Dörtgen ve Deltoid', undefined, [0, 0.2]),
      t('Dikdörtgen ve Kare', undefined, [2, 1.4]),
      t('Çemberde Açılar'),
      t('Çemberde Uzunluk'),
      t('Daire'),
      t('Prizmalar'),
      t('Piramitler'),
      t('Küre'),
      t('Koordinat Düzlemi ve Noktanın Analitiği', undefined, [0, 0.7]),
      t('Vektörler'),
      t('Doğrunun Analitiği'),
      t('Tekrar Eden, Dönen ve Yansıyan Şekiller'),
    ],
    note: 'Açılar-Üçgenler son 5 yılda 4–5 soru; katı cisimler (prizma, piramit, küre) her yıl 2 soru.',
  },
  {
    key: 'fizik',
    name: 'Fizik',
    emoji: '⚛️',
    color: colors.subjectPink,
    topics: [
      t('Fizik Bilimine Giriş', undefined, [0, 0.3]),
      t('Madde ve Özellikleri', undefined, [1, 0.8]),
      t('Basınç ve Kaldırma Kuvveti', undefined, [0, 0.7]),
      t('Isı, Sıcaklık ve Genleşme', undefined, [1, 1]),
      t('Hareket ve Kuvvet', undefined, [1, 1]),
      t('İş, Güç ve Enerji', undefined, [0, 0.1]),
      t('Elektrostatik', undefined, [1, 0.1]),
      t('Elektrik ve Manyetizma', ['Elektrik akımı ve devreler', 'Elektriksel enerji ve güç', 'Manyetizma'], [1, 1.2]),
      t('Optik', undefined, [1, 1.4]),
      t('Dalgalar', undefined, [1, 0.6]),
      t('Dünya ve Uzay'),
      t('Basit Makineler'),
    ],
  },
  {
    key: 'kimya',
    name: 'Kimya',
    emoji: '🧪',
    color: colors.subjectGreen,
    topics: list(
      'Kimya Bilimi',
      'Atom ve Yapısı',
      'Periyodik Sistem',
      'Kimyasal Türler Arası Etkileşimler',
      'Asitler, Bazlar ve Tuzlar',
      'Bileşikler',
      'Kimyasal Tepkimeler',
      'Kimyanın Temel Yasaları',
      'Maddenin Halleri',
      'Karışımlar',
      'Endüstride ve Canlılarda Enerji',
      'Kimya Her Yerde',
    ),
  },
  {
    key: 'biyoloji',
    name: 'Biyoloji',
    emoji: '🧬',
    color: colors.subjectLime,
    topics: list(
      'Biyoloji Bilimi',
      'Canlıların Yapısında Bulunan Temel Bileşenler',
      'Hücrenin Yapısı ve İşlevi',
      'Canlıların Çeşitliliği ve Sınıflandırılması',
      'Üreme',
      'İnsanda Üreme Sistemi',
      'Kalıtımın Genel İlkeleri',
      'Modern Genetik Uygulamaları',
      'Ekosistem Ekolojisi',
      'Dünyamız',
      'Canlılarda Enerji Dönüşümü',
      'Solunum',
      'İnsan Fizyolojisi',
      'Komünite ve Popülasyon Ekolojisi',
      'Hayatın Başlangıcı ve Evrim',
    ),
  },
  {
    key: 'tarih',
    name: 'Tarih',
    emoji: '🏛️',
    color: colors.subjectOrange,
    topics: list(
      'Uygarlığın Doğuşu ve İlk Uygarlıklar',
      'İlk Türk Devletleri',
      'İslam Tarihi ve Uygarlığı',
      'Türklerin İslamiyeti Kabulü ve Türk-İslam Devletleri',
      'Türkiye Tarihi',
      'Beylikten Devlete (1300-1453)',
      'Dünya Gücü: Osmanlı Devleti',
      'Arayış Yılları (17. Yüzyıl)',
      'Avrupa ve Osmanlı Devleti (18. Yüzyıl)',
      'En Uzun Yüzyıl (1800-1922)',
      '20. Yüzyıl Başlarında Osmanlı Devleti',
      'I. Dünya Savaşı ve Milli Mücadeleye Hazırlık',
      'Kurtuluş Savaşında Cepheler',
      'Türk İnkılabı',
      'Atatürkçülük ve Atatürk İlkeleri',
      'Türk Dış Politikası',
    ),
  },
  {
    key: 'cografya',
    name: 'Coğrafya',
    emoji: '🌍',
    color: colors.subjectTeal,
    topics: list(
      'Doğa ve İnsan',
      'Harita Bilgisi',
      'Coğrafi Konum',
      'Dünya\'nın Şekli ve Hareketleri',
      'İklim Bilgisi',
      'Türkiye\'nin İklimi ve Yer Şekilleri',
      'Yer\'in Şekillenmesi: İç ve Dış Kuvvetler',
      'Toprak Tipleri',
      'Nüfus',
      'Ortak Payda: Bölge',
      'Ulaşım Yolları',
      'Çevre ve İnsan',
      'Doğal Afetler',
    ),
  },
  {
    key: 'felsefe',
    name: 'Felsefe',
    emoji: '🤔',
    color: colors.subjectBrown,
    topics: list('Bilgi Felsefesi', 'Bilim Felsefesi', 'Varlık Felsefesi', 'Ahlak Felsefesi', 'Siyaset Felsefesi', 'Sanat Felsefesi', 'Din Felsefesi'),
  },
  {
    key: 'din',
    name: 'Din Kültürü',
    emoji: '🕌',
    color: colors.subjectSlate,
    topics: list(
      'Kur\'an ve Yorumu',
      'Hz. Muhammed\'in Hayatı',
      'İslam Düşüncesinde Yorumlar',
      'İslam Düşüncesinde Tasavvuf',
      'Vahiy ve Akıl, Kur\'an Yorumları',
      'İslam\'a Göre Kötü Alışkanlıklar',
    ),
  },
];

// =====================================================================
// AYT
// =====================================================================
const AYT: CurriculumSubject[] = [
  {
    key: 'matematik',
    name: 'Matematik',
    emoji: '🧮',
    color: colors.subjectBlue,
    note: 'AYT Matematik TYT konularının üzerine kurulur; temel konular (sayılar, fonksiyonlar, polinomlar) sağlam olmalı.',
    topics: list(
      'Fonksiyonlar',
      'Polinomlar',
      'İkinci Dereceden Denklemler',
      'Karmaşık Sayılar',
      'Parabol',
      'Eşitsizlikler',
      'Permütasyon, Kombinasyon, Binom',
      'Olasılık',
      'Mantık',
      'Modüler Aritmetik',
      'Logaritma',
      'Diziler',
      'Seriler',
      'Trigonometri',
      'Limit ve Süreklilik',
      'Türev',
      'İntegral',
    ),
  },
  {
    key: 'geometri',
    name: 'Geometri',
    emoji: '📐',
    color: colors.subjectIndigo,
    topics: list(
      'Doğruda ve Üçgende Açılar',
      'Özel Üçgenler ve Trigonometrik Bağıntılar',
      'Üçgende Alan, Açıortay, Kenarortay',
      'Üçgende Eşlik ve Benzerlik',
      'Çokgenler ve Dörtgenler',
      'Çemberde Açılar ve Uzunluk',
      'Daire',
      'Katı Cisimler (Prizma, Piramit, Küre)',
      'Noktanın ve Doğrunun Analitiği',
      'Dönüşümlerle Geometri',
      'Çemberin Analitiği',
      'Genel Konik Tanımı (Dış Merkezlik)',
    ),
  },
  {
    key: 'fizik',
    name: 'Fizik',
    emoji: '⚛️',
    color: colors.subjectPink,
    topics: list(
      'Vektörler ve Kuvvet',
      'Kuvvet ve Hareket (Newton\'un Hareket Yasaları)',
      'Atışlar',
      'İş, Güç, Enerji',
      'İtme ve Momentum',
      'Tork ve Denge',
      'Elektrik Alan ve Potansiyel',
      'Manyetizma ve Elektromanyetik İndüksiyon',
      'Alternatif Akım ve Transformatörler',
      'Çembersel Hareket',
      'Basit Harmonik Hareket',
      'Dalga Mekaniği',
      'Atom Fiziğine Giriş ve Radyoaktivite',
      'Modern Fizik',
      'Modern Fiziğin Teknolojideki Uygulamaları',
    ),
  },
  {
    key: 'kimya',
    name: 'Kimya',
    emoji: '🧪',
    color: colors.subjectGreen,
    topics: list(
      'Modern Atom Teorisi',
      'Gazlar',
      'Sıvı Çözeltiler ve Çözünürlük',
      'Kimya ve Enerji',
      'Tepkimelerde Hız',
      'Kimyasal Denge',
      'Asit-Baz Dengesi',
      'Çözünürlük Dengesi',
      'Kimya ve Elektrik',
      'Karbon Kimyasına Giriş',
      'Organik Bileşikler',
      'Enerji Kaynakları ve Bilimsel Gelişmeler',
    ),
  },
  {
    key: 'biyoloji',
    name: 'Biyoloji',
    emoji: '🧬',
    color: colors.subjectLime,
    topics: list(
      'Sinir Sistemi',
      'Endokrin Sistem',
      'Duyu Organları',
      'Destek ve Hareket Sistemi',
      'Sindirim Sistemi',
      'Dolaşım ve Bağışıklık Sistemi',
      'Solunum Sistemi',
      'Boşaltım Sistemi',
      'Üreme Sistemi ve Embriyonik Gelişim',
      'Komünite ve Popülasyon Ekolojisi',
      'Genden Proteine (Nükleik Asitler, Protein Sentezi)',
      'Canlılarda Enerji Dönüşümleri (Fotosentez, Kemosentez, Solunum)',
      'Bitki Biyolojisi',
      'Canlılar ve Çevre',
    ),
  },
  {
    key: 'edebiyat',
    name: 'Edebiyat',
    emoji: '✒️',
    color: colors.subjectRed,
    topics: list(
      'Güzel Sanatlar ve Edebiyat',
      'Metinlerin Sınıflandırılması',
      'Şiir Bilgisi',
      'Söz Sanatları',
      'İslamiyet Öncesi Türk Edebiyatı',
      'İslami Dönem (Geçiş Dönemi) Türk Edebiyatı',
      'Halk Edebiyatı',
      'Divan Edebiyatı',
      'Edebi Akımlar',
      'Tanzimat Edebiyatı',
      'Servet-i Fünun Edebiyatı',
      'Fecr-i Âti Edebiyatı',
      'Milli Edebiyat',
      'Cumhuriyet Dönemi Türk Edebiyatı',
      'Batı Edebiyatı',
    ),
  },
  {
    key: 'tarih',
    name: 'Tarih',
    emoji: '🏛️',
    color: colors.subjectOrange,
    topics: list(
      'Uygarlığın Doğuşu ve İlk Çağ Uygarlıkları',
      'İlk Türk Devletleri',
      'Türk-İslam Devletleri',
      'Beylikten Devlete (Kuruluş Dönemi)',
      'Dünya Gücü: Osmanlı Devleti (Yükselme Dönemi)',
      'Osmanlı Devleti\'nin Kültür ve Uygarlığı',
      'Arayış Yılları (Duraklama Dönemi)',
      '18. Yüzyılda Değişim ve Diplomasi (Gerileme Dönemi)',
      'En Uzun Yüzyıl (Dağılma Dönemi)',
      'Mustafa Kemal Atatürk\'ün Hayatı',
      'Milli Mücadele\'nin Hazırlık Dönemi',
      'Kurtuluş Savaşında Cepheler',
      'Türk İnkılabı',
      'Atatürkçülük ve Atatürk İlkeleri',
      '20. Yüzyıl Başlarında Dünya',
      'II. Dünya Savaşı (1939-1945)',
      'Soğuk Savaş Dönemi',
      'Yumuşama (Detant) Dönemi ve Sonrası',
      'Küreselleşen Dünya',
      'Türklerde Devlet Teşkilatı',
      'Türklerde Toplum Yapısı',
      'Türklerde Hukuk',
      'Türklerde Ekonomi',
      'Türklerde Eğitim',
      'Türklerde Sanat',
    ),
  },
  {
    key: 'cografya',
    name: 'Coğrafya',
    emoji: '🌍',
    color: colors.subjectTeal,
    topics: list(
      'Doğal Sistemler',
      'Beşeri Sistemler',
      'Mekânsal Bir Sentez: Türkiye',
      'Küresel Ortam: Bölgeler ve Ülkeler',
      'Ülkeler ve Uluslararası Örgütler',
      'Çevre ve Toplum',
    ),
  },
  {
    key: 'felsefe',
    name: 'Felsefe',
    emoji: '🤔',
    color: colors.subjectBrown,
    topics: list('Felsefenin Alanı', 'Bilgi Felsefesi', 'Bilim Felsefesi', 'Varlık Felsefesi', 'Ahlak Felsefesi', 'Siyaset Felsefesi', 'Sanat Felsefesi', 'Din Felsefesi'),
  },
  {
    key: 'mantik',
    name: 'Mantık',
    emoji: '🧩',
    color: colors.subjectPurple,
    topics: list('Mantığa Giriş', 'Klasik Mantık', 'Mantık ve Dil', 'Sembolik Mantık'),
  },
  {
    key: 'psikoloji',
    name: 'Psikoloji',
    emoji: '🧠',
    color: colors.subjectPink,
    topics: list('Psikoloji Bilimini Tanıyalım', 'Psikolojinin Temel Süreçleri', 'Öğrenme, Bellek, Düşünme', 'Ruh Sağlığının Temelleri'),
  },
  {
    key: 'sosyoloji',
    name: 'Sosyoloji',
    emoji: '👥',
    color: colors.subjectGold,
    topics: list('Sosyolojiye Giriş', 'Birey ve Toplum', 'Toplumsal Yapı', 'Toplumsal Değişme ve Gelişme', 'Toplum ve Kültür', 'Toplumsal Kurumlar'),
  },
  {
    key: 'din',
    name: 'Din Kültürü',
    emoji: '🕌',
    color: colors.subjectSlate,
    topics: list(
      'Kur\'an-ı Kerim\'in Anlaşılması ve Kavranması',
      'İnsan ve Din',
      'İslam ve İbadetler',
      'İslam Düşüncesinde Yorumlar, Mezhepler',
      'Hz. Muhammed\'in Hayatı, Örnekliği ve Onu Anlama',
      'İslam ve Bilim, Estetik, Barış',
      'Yaşayan Dinler ve Benzer Özellikleri',
    ),
  },
];

export const CURRICULUM: Record<ExamType, CurriculumSubject[]> = { LGS, TYT, AYT };

export function findCurriculumSubject(exam: ExamType, key: string | null | undefined): CurriculumSubject | undefined {
  return key ? CURRICULUM[exam].find((s) => s.key === key) : undefined;
}

/** Öğrencinin hedef/sınıf bilgisine göre varsayılan sınav: 8. sınıf veya "LGS" → LGS, "AYT"/alan → AYT, yoksa TYT. */
export function defaultExamFor(student: { grade?: string; target?: string; lastExamType?: ExamType | null } | undefined): ExamType {
  if (!student) return 'LGS';
  if (student.lastExamType) return student.lastExamType;
  const text = `${student.grade ?? ''} ${student.target ?? ''}`.toLocaleUpperCase('tr-TR');
  if (/LGS|\b[5-8]\.? ?SINIF|ORTAOKUL/.test(text)) return 'LGS';
  if (/AYT|SAYISAL|EŞİT|SÖZEL|DİL/.test(text)) return 'AYT';
  if (/TYT|YKS|1[0-2]\.? ?SINIF|MEZUN/.test(text)) return 'TYT';
  return 'LGS';
}

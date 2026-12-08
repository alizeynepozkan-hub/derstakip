/**
 * Uygulamanın tasarım sistemi: renkler, boşluklar, köşe yarıçapları ve yazı stilleri.
 * Tüm bileşenler renk/ölçü değerlerini buradan alır; tasarım değişikliği tek yerden yapılır.
 */
import { Platform, TextStyle, ViewStyle } from 'react-native';

export const colors = {
  // Ana marka rengi (indigo) ve tonları
  primary: '#4F46E5',
  primaryDark: '#4338CA',
  primarySoft: '#EEF2FF',

  // Durum renkleri
  success: '#16A34A',
  successSoft: '#DCFCE7',
  warning: '#D97706',
  warningSoft: '#FEF3C7',
  danger: '#DC2626',
  dangerSoft: '#FEE2E2',
  info: '#0284C7',
  infoSoft: '#E0F2FE',

  // Nötr yüzeyler ve metin
  background: '#F7F8FC',
  surface: '#FFFFFF',
  border: '#E5E7EB',
  text: '#111827',
  textMuted: '#6B7280',
  textLight: '#9CA3AF',
  white: '#FFFFFF',

  // Video kapak resimlerinin üzerindeki yarı saydam etiketler (süre, oynat)
  overlay: 'rgba(0, 0, 0, 0.7)',

  // Günlük program: ders ve blok türü renkleri
  subjectRed: '#E5484D',
  subjectBlue: '#2F6FDB',
  subjectGreen: '#18A37A',
  subjectOrange: '#F08C2B',
  subjectPurple: '#8B5CF6',
  subjectTeal: '#0EA5B7',
  subjectPink: '#D6409F',
  subjectBrown: '#A16207',
  subjectIndigo: '#4F46E5',
  subjectLime: '#65A30D',
  subjectSlate: '#64748B',
  subjectGold: '#F5C54A',
  restBlue: '#9CC8F0',
} as const;

export const spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 28,
} as const;

export const radius = {
  sm: 8,
  md: 12,
  lg: 16,
  xl: 22,
  full: 999,
} as const;

export const typography: Record<'title' | 'heading' | 'subheading' | 'body' | 'caption' | 'label', TextStyle> = {
  title: { fontSize: 26, fontWeight: '700', color: colors.text },
  heading: { fontSize: 18, fontWeight: '700', color: colors.text },
  subheading: { fontSize: 15, fontWeight: '600', color: colors.text },
  body: { fontSize: 15, fontWeight: '400', color: colors.text },
  caption: { fontSize: 13, fontWeight: '400', color: colors.textMuted },
  label: { fontSize: 13, fontWeight: '600', color: colors.textMuted },
};

/** Kartlar için hafif, platforma uygun gölge. */
export const shadow: ViewStyle = Platform.select<ViewStyle>({
  ios: {
    shadowColor: '#1F2937',
    shadowOpacity: 0.06,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 4 },
  },
  android: { elevation: 2 },
  default: { boxShadow: '0 4px 12px rgba(31, 41, 55, 0.06)' },
}) as ViewStyle;

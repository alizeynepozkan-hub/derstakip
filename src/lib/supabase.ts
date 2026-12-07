/**
 * Uygulamanın tek Supabase istemcisi. Tüm veri tabanı ve oturum işlemleri bunun üzerinden yapılır.
 * Bağlantı bilgileri .env.local dosyasındaki EXPO_PUBLIC_SUPABASE_URL ve
 * EXPO_PUBLIC_SUPABASE_ANON_KEY değişkenlerinden okunur (bkz. .env.example).
 */
import 'react-native-url-polyfill/auto';
import { createClient } from '@supabase/supabase-js';
import { AppState, Platform } from 'react-native';

import type { Database } from '@/types/database';

import { authStorage } from './secureStorage';

const url = process.env.EXPO_PUBLIC_SUPABASE_URL ?? '';
const anonKey = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY ?? '';

/** .env.local doldurulmadıysa false: uygulama çökmek yerine kurulum ekranını gösterir. */
export const isSupabaseConfigured = /^https?:\/\//.test(url) && anonKey.length > 20;

export const supabase = createClient<Database>(
  isSupabaseConfigured ? url : 'http://localhost:54321',
  isSupabaseConfigured ? anonKey : 'yapilandirilmamis',
  {
    auth: {
      storage: authStorage,
      autoRefreshToken: true,
      persistSession: true,
      detectSessionInUrl: false,
    },
  },
);

// Mobilde uygulama ön plandayken oturum anahtarı otomatik yenilenir, arka plandayken durur.
if (Platform.OS !== 'web') {
  AppState.addEventListener('change', (state) => {
    if (state === 'active') supabase.auth.startAutoRefresh();
    else supabase.auth.stopAutoRefresh();
  });
}

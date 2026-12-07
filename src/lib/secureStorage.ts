/**
 * Supabase oturum anahtarlarının saklandığı yer.
 * - iOS/Android: expo-secure-store (cihazın şifreli anahtar deposu: Keychain / Keystore).
 *   SecureStore tek değerde ~2 KB sınırına sahip olduğundan, uzun oturum verisi parçalara bölünür.
 * - Web: tarayıcının localStorage'ı (sunucu tarafı ön-işlemede window yoksa sessizce atlanır).
 */
import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';

const CHUNK_SIZE = 1800;
// SecureStore anahtarlarında sadece harf, rakam, ".", "-" ve "_" kullanılabilir.
const safeKey = (key: string) => key.replace(/[^A-Za-z0-9._-]/g, '_');

const nativeStorage = {
  async getItem(key: string): Promise<string | null> {
    const k = safeKey(key);
    const countRaw = await SecureStore.getItemAsync(`${k}.count`);
    if (!countRaw) return null;
    const parts: string[] = [];
    for (let i = 0; i < Number(countRaw); i++) {
      const part = await SecureStore.getItemAsync(`${k}.${i}`);
      if (part == null) return null; // Eksik parça: oturum bozulmuş, yok say
      parts.push(part);
    }
    return parts.join('');
  },
  async setItem(key: string, value: string): Promise<void> {
    const k = safeKey(key);
    await nativeStorage.removeItem(key);
    const count = Math.ceil(value.length / CHUNK_SIZE);
    for (let i = 0; i < count; i++) {
      await SecureStore.setItemAsync(`${k}.${i}`, value.slice(i * CHUNK_SIZE, (i + 1) * CHUNK_SIZE));
    }
    await SecureStore.setItemAsync(`${k}.count`, String(count));
  },
  async removeItem(key: string): Promise<void> {
    const k = safeKey(key);
    const countRaw = await SecureStore.getItemAsync(`${k}.count`);
    const count = Number(countRaw ?? 0);
    for (let i = 0; i < count; i++) await SecureStore.deleteItemAsync(`${k}.${i}`);
    await SecureStore.deleteItemAsync(`${k}.count`);
  },
};

const hasWindow = () => typeof window !== 'undefined' && !!window.localStorage;

const webStorage = {
  async getItem(key: string) {
    return hasWindow() ? window.localStorage.getItem(key) : null;
  },
  async setItem(key: string, value: string) {
    if (hasWindow()) window.localStorage.setItem(key, value);
  },
  async removeItem(key: string) {
    if (hasWindow()) window.localStorage.removeItem(key);
  },
};

export const authStorage = Platform.OS === 'web' ? webStorage : nativeStorage;

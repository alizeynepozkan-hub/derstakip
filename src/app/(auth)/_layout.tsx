/**
 * (auth) grubu: giriş ve kayıt sayfaları. Parantezli klasör adı URL'de görünmez
 * (adresler /login ve /register olur). Başlık çubuğu gizlidir, kendi tasarımımız kullanılır.
 */
import { Stack } from 'expo-router';

export default function AuthGroupLayout() {
  return <Stack screenOptions={{ headerShown: false, animation: 'fade' }} />;
}

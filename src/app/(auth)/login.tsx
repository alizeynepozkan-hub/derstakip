/**
 * GİRİŞ SAYFASI (/login)
 * E-posta ve şifre ile Supabase'e giriş. Rol (öğretmen/öğrenci) hesaptan okunduğu için
 * burada seçilmez; giriş başarılı olunca kök düzen kullanıcıyı doğru panele yönlendirir.
 */
import { Link } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { AuthLayout, FormMessage } from '@/components/auth';
import { Button, TextField } from '@/components/ui';
import { colors, spacing } from '@/constants/theme';
import { useAuth } from '@/context/AuthContext';

export default function LoginScreen() {
  const { signIn } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errors, setErrors] = useState<{ email?: string; password?: string }>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async () => {
    const next: typeof errors = {};
    if (!/^\S+@\S+\.\S+$/.test(email.trim())) next.email = 'Geçerli bir e-posta adresi girin.';
    if (password.length < 6) next.password = 'Şifre en az 6 karakter olmalıdır.';
    setErrors(next);
    setFormError(null);
    if (Object.keys(next).length) return;

    setLoading(true);
    try {
      await signIn({ email: email.trim(), password });
    } catch (e) {
      setFormError(e instanceof Error ? e.message : String(e));
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthLayout
      title="Tekrar hoş geldin"
      subtitle="Devam etmek için hesabına giriş yap."
      footer={
        <View style={styles.footer}>
          <Text style={styles.footerText}>Hesabın yok mu? </Text>
          <Link href="/register" replace style={styles.link}>
            Kayıt ol
          </Link>
        </View>
      }
    >
      {formError && <FormMessage type="error" text={formError} />}
      <TextField
        label="E-posta"
        placeholder="ornek@mail.com"
        keyboardType="email-address"
        autoCapitalize="none"
        autoComplete="email"
        value={email}
        onChangeText={setEmail}
        error={errors.email}
      />
      <TextField
        label="Şifre"
        placeholder="••••••"
        secureTextEntry
        autoComplete="password"
        value={password}
        onChangeText={setPassword}
        error={errors.password}
        onSubmitEditing={handleSubmit}
      />
      <Button title="Giriş Yap" onPress={handleSubmit} loading={loading} style={styles.button} />
    </AuthLayout>
  );
}

const styles = StyleSheet.create({
  button: { marginTop: spacing.xs },
  footer: { flexDirection: 'row', justifyContent: 'center', alignItems: 'center' },
  footerText: { fontSize: 14, color: colors.textMuted },
  link: { fontSize: 14, fontWeight: '700', color: colors.primary },
});

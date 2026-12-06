/**
 * GİRİŞ SAYFASI (/login)
 * Rol seçimi + e-posta/şifre formu. Şimdilik doğrulama sadece istemci tarafında,
 * oturum AuthContext içindeki sahte signIn ile açılır.
 */
import { Link } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { AuthLayout, RoleSelector } from '@/components/auth';
import { Button, TextField } from '@/components/ui';
import { colors, spacing } from '@/constants/theme';
import { useAuth } from '@/context/AuthContext';
import type { UserRole } from '@/types';

export default function LoginScreen() {
  const { signIn } = useAuth();
  const [role, setRole] = useState<UserRole>('teacher');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errors, setErrors] = useState<{ email?: string; password?: string }>({});
  const [loading, setLoading] = useState(false);

  const handleSubmit = async () => {
    const next: typeof errors = {};
    if (!/^\S+@\S+\.\S+$/.test(email.trim())) next.email = 'Geçerli bir e-posta adresi girin.';
    if (password.length < 6) next.password = 'Şifre en az 6 karakter olmalıdır.';
    setErrors(next);
    if (Object.keys(next).length) return;

    setLoading(true);
    try {
      await signIn({ email: email.trim(), password, role });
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
      <RoleSelector value={role} onChange={setRole} />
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

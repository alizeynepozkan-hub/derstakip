/**
 * KAYIT SAYFASI (/register)
 * Ad soyad, e-posta, şifre ve rol ile yeni hesap oluşturur (şimdilik sahte signUp).
 */
import { Link } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { AuthLayout, RoleSelector } from '@/components/auth';
import { Button, TextField } from '@/components/ui';
import { colors, spacing } from '@/constants/theme';
import { useAuth } from '@/context/AuthContext';
import type { UserRole } from '@/types';

type Errors = Partial<Record<'fullName' | 'email' | 'password', string>>;

export default function RegisterScreen() {
  const { signUp } = useAuth();
  const [role, setRole] = useState<UserRole>('student');
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errors, setErrors] = useState<Errors>({});
  const [loading, setLoading] = useState(false);

  const handleSubmit = async () => {
    const next: Errors = {};
    if (fullName.trim().split(' ').length < 2) next.fullName = 'Ad ve soyadınızı girin.';
    if (!/^\S+@\S+\.\S+$/.test(email.trim())) next.email = 'Geçerli bir e-posta adresi girin.';
    if (password.length < 6) next.password = 'Şifre en az 6 karakter olmalıdır.';
    setErrors(next);
    if (Object.keys(next).length) return;

    setLoading(true);
    try {
      await signUp({ fullName: fullName.trim(), email: email.trim(), password, role });
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthLayout
      title="Hesap oluştur"
      subtitle="Birkaç adımda DersTakip'e katıl."
      footer={
        <View style={styles.footer}>
          <Text style={styles.footerText}>Zaten hesabın var mı? </Text>
          <Link href="/login" replace style={styles.link}>
            Giriş yap
          </Link>
        </View>
      }
    >
      <RoleSelector value={role} onChange={setRole} />
      <TextField label="Ad Soyad" placeholder="Adınız Soyadınız" autoComplete="name" value={fullName} onChangeText={setFullName} error={errors.fullName} />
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
        placeholder="En az 6 karakter"
        secureTextEntry
        autoComplete="new-password"
        value={password}
        onChangeText={setPassword}
        error={errors.password}
      />
      <Button title="Kayıt Ol" onPress={handleSubmit} loading={loading} style={styles.button} />
    </AuthLayout>
  );
}

const styles = StyleSheet.create({
  button: { marginTop: spacing.xs },
  footer: { flexDirection: 'row', justifyContent: 'center', alignItems: 'center' },
  footerText: { fontSize: 14, color: colors.textMuted },
  link: { fontSize: 14, fontWeight: '700', color: colors.primary },
});

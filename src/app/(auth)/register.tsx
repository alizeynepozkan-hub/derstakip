/**
 * KAYIT SAYFASI (/register)
 * Ad soyad, e-posta, şifre ve rol ile Supabase'te hesap oluşturur.
 * Rol ve ad, veri tabanındaki tetikleyici tarafından "profiles" tablosuna yazılır.
 * Supabase'te e-posta doğrulaması açıksa kullanıcıya gelen kutusunu kontrol etmesi söylenir.
 */
import { Link } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { AuthLayout, FormMessage, RoleSelector } from '@/components/auth';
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
  const [formError, setFormError] = useState<string | null>(null);
  const [confirmEmail, setConfirmEmail] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async () => {
    const next: Errors = {};
    if (fullName.trim().split(/\s+/).length < 2) next.fullName = 'Ad ve soyadınızı girin.';
    if (!/^\S+@\S+\.\S+$/.test(email.trim())) next.email = 'Geçerli bir e-posta adresi girin.';
    if (password.length < 6) next.password = 'Şifre en az 6 karakter olmalıdır.';
    setErrors(next);
    setFormError(null);
    if (Object.keys(next).length) return;

    setLoading(true);
    try {
      const result = await signUp({ fullName: fullName.trim(), email: email.trim(), password, role });
      // Doğrulama gerekmiyorsa oturum açılır ve kök düzen yönlendirir; gerekiyorsa bilgi gösterilir.
      if (result.needsEmailConfirmation) setConfirmEmail(email.trim());
    } catch (e) {
      setFormError(e instanceof Error ? e.message : String(e));
    } finally {
      setLoading(false);
    }
  };

  const footer = (
    <View style={styles.footer}>
      <Text style={styles.footerText}>Zaten hesabın var mı? </Text>
      <Link href="/login" replace style={styles.link}>
        Giriş yap
      </Link>
    </View>
  );

  if (confirmEmail) {
    return (
      <AuthLayout title="E-postanı doğrula" subtitle="Hesabın oluşturuldu, son bir adım kaldı." footer={footer}>
        <FormMessage
          type="info"
          text={`${confirmEmail} adresine bir doğrulama bağlantısı gönderdik. Bağlantıya tıkladıktan sonra buradan giriş yapabilirsin.`}
        />
      </AuthLayout>
    );
  }

  return (
    <AuthLayout title="Hesap oluştur" subtitle="Birkaç adımda DersTakip'e katıl." footer={footer}>
      {formError && <FormMessage type="error" text={formError} />}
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

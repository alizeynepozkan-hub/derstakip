/**
 * "/" adresi: kullanıcıyı durumuna göre doğru sayfaya yönlendirir.
 * Giriş yapılmamışsa /login, öğretmense /teacher, öğrenciyse /student.
 */
import { Redirect } from 'expo-router';

import { useAuth } from '@/context/AuthContext';

export default function Index() {
  const { user } = useAuth();
  if (!user) return <Redirect href="/login" />;
  return <Redirect href={user.role === 'teacher' ? '/teacher' : '/student'} />;
}

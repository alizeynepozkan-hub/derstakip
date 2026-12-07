/**
 * Giriş yapan kullanıcının profilini (ad, rol) okur.
 * Profil satırı kayıt sırasında veri tabanı tetikleyicisi tarafından oluşturulur.
 */
import { supabase } from '@/lib/supabase';
import type { User } from '@/types';

export async function fetchProfile(userId: string): Promise<User | null> {
  const { data, error } = await supabase.from('profiles').select('id, full_name, email, role').eq('id', userId).maybeSingle();
  if (error) throw error;
  if (!data) return null;
  return { id: data.id, fullName: data.full_name, email: data.email, role: data.role };
}

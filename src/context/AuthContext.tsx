/**
 * Oturum yönetimi (Supabase Auth).
 * - Uygulama açılınca cihazda saklanan oturumu geri yükler (tekrar giriş gerekmez).
 * - Giriş yapan kullanıcının profilini (ad, rol) veri tabanından okur; yönlendirme role göre yapılır.
 * - signIn / signUp / signOut fonksiyonlarını tüm ekranlara sağlar.
 */
import type { Session } from '@supabase/supabase-js';
import { createContext, ReactNode, useCallback, useContext, useEffect, useMemo, useState } from 'react';

import { isSupabaseConfigured, supabase } from '@/lib/supabase';
import { toTurkishMessage } from '@/services/errors';
import { fetchProfile } from '@/services/profile';
import type { User, UserRole } from '@/types';

interface SignInParams {
  email: string;
  password: string;
}

interface SignUpParams extends SignInParams {
  fullName: string;
  role: UserRole;
}

export interface SignUpResult {
  /** Supabase'te e-posta doğrulaması açıksa true: kullanıcı önce gelen kutusundaki bağlantıya tıklamalı. */
  needsEmailConfirmation: boolean;
}

interface AuthContextValue {
  user: User | null;
  /** Kayıtlı oturum kontrol edilirken true (açılış ekranı gösterilir). */
  isLoading: boolean;
  /** Oturum var ama profil okunamadıysa hata mesajı. */
  profileError: string | null;
  signIn: (params: SignInParams) => Promise<void>;
  signUp: (params: SignUpParams) => Promise<SignUpResult>;
  signOut: () => Promise<void>;
  retryProfile: () => void;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(isSupabaseConfigured);
  const [profileError, setProfileError] = useState<string | null>(null);
  const [profileAttempt, setProfileAttempt] = useState(0);

  // 1) Kayıtlı oturumu yükle ve oturum değişikliklerini dinle
  useEffect(() => {
    if (!isSupabaseConfigured) return;

    supabase.auth
      .getSession()
      .then(({ data }) => {
        setSession(data.session);
        if (!data.session) setIsLoading(false);
      })
      .catch(() => setIsLoading(false));

    const { data: listener } = supabase.auth.onAuthStateChange((_event, newSession) => {
      setSession(newSession);
      if (!newSession) {
        setUser(null);
        setIsLoading(false);
      }
    });
    return () => listener.subscription.unsubscribe();
  }, []);

  // 2) Oturum açılınca profili (rol bilgisi) oku
  const userId = session?.user.id;
  useEffect(() => {
    if (!userId) return;
    let cancelled = false;
    fetchProfile(userId)
      .then((profile) => {
        if (cancelled) return;
        if (profile) {
          setUser(profile);
          setProfileError(null);
        }
        else setProfileError('Hesabına ait profil bulunamadı. Veri tabanı kurulumu tamamlanmamış olabilir.');
      })
      .catch((e) => !cancelled && setProfileError(toTurkishMessage(e)))
      .finally(() => !cancelled && setIsLoading(false));
    return () => {
      cancelled = true;
    };
  }, [userId, profileAttempt]);

  const signIn = useCallback(async ({ email, password }: SignInParams) => {
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) throw new Error(toTurkishMessage(error));
  }, []);

  const signUp = useCallback(async ({ fullName, email, password, role }: SignUpParams) => {
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      // Veri tabanındaki handle_new_user tetikleyicisi profili bu bilgilerle oluşturur.
      options: { data: { full_name: fullName, role } },
    });
    if (error) throw new Error(toTurkishMessage(error));
    // E-posta zaten kayıtlıysa Supabase güvenlik gereği hata vermez, kimliği boş bir kullanıcı döner.
    if (data.user && data.user.identities?.length === 0) {
      throw new Error(toTurkishMessage('User already registered'));
    }
    return { needsEmailConfirmation: !data.session };
  }, []);

  const signOut = useCallback(async () => {
    await supabase.auth.signOut();
    setUser(null);
    setProfileError(null);
  }, []);

  const retryProfile = useCallback(() => {
    setProfileError(null);
    setIsLoading(true);
    setProfileAttempt((n) => n + 1);
  }, []);

  const value = useMemo(
    () => ({ user, isLoading, profileError, signIn, signUp, signOut, retryProfile }),
    [user, isLoading, profileError, signIn, signUp, signOut, retryProfile],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth, AuthProvider içinde kullanılmalıdır.');
  return ctx;
}

/**
 * Oturum yönetimi (şimdilik sahte/mock).
 * Giriş yapan kullanıcıyı ve rolünü tutar; yönlendirme bu bilgiye göre yapılır.
 * Supabase aşamasında signIn/signUp/signOut içleri Supabase Auth çağrılarıyla değiştirilecek,
 * bileşenlerin kullandığı arayüz (useAuth) aynı kalacak.
 */
import { createContext, ReactNode, useCallback, useContext, useMemo, useState } from 'react';

import type { User, UserRole } from '@/types';

interface SignInParams {
  email: string;
  password: string;
  role: UserRole;
}

interface SignUpParams extends SignInParams {
  fullName: string;
}

interface AuthContextValue {
  user: User | null;
  signIn: (params: SignInParams) => Promise<void>;
  signUp: (params: SignUpParams) => Promise<void>;
  signOut: () => void;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

const DEMO_NAMES: Record<UserRole, string> = {
  teacher: 'Ayşe Kara',
  student: 'Elif Yılmaz',
};

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);

  const signIn = useCallback(async ({ email, role }: SignInParams) => {
    // TODO(Supabase): supabase.auth.signInWithPassword({ email, password })
    setUser({ id: `demo-${role}`, fullName: DEMO_NAMES[role], email, role });
  }, []);

  const signUp = useCallback(async ({ fullName, email, role }: SignUpParams) => {
    // TODO(Supabase): supabase.auth.signUp(...) + profiles tablosuna rol kaydı
    setUser({ id: `demo-${role}`, fullName, email, role });
  }, []);

  const signOut = useCallback(() => {
    // TODO(Supabase): supabase.auth.signOut()
    setUser(null);
  }, []);

  const value = useMemo(() => ({ user, signIn, signUp, signOut }), [user, signIn, signUp, signOut]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth, AuthProvider içinde kullanılmalıdır.');
  return ctx;
}

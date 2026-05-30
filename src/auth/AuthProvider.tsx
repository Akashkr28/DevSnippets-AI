import { createContext, ReactNode, useContext, useEffect, useMemo, useState } from 'react';

import {
  getAuthState,
  signIn as signInService,
  signInWithProvider as signInWithProviderService,
  signOut as signOutService,
  signUp as signUpService
} from '@/services/auth';
import { AuthProviderId, AuthUser } from '@/types';

type AuthContextValue = {
  user: AuthUser | null;
  hasAccount: boolean;
  loading: boolean;
  signIn: (email: string, password: string) => Promise<void>;
  signUp: (name: string, email: string, password: string) => Promise<void>;
  signInWithProvider: (provider: Exclude<AuthProviderId, 'email'>) => Promise<void>;
  signOut: () => Promise<void>;
  refreshAuth: () => Promise<void>;
};

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [hasAccount, setHasAccount] = useState(false);
  const [loading, setLoading] = useState(true);

  async function refreshAuth() {
    const state = await getAuthState();
    setUser(state.user);
    setHasAccount(state.hasAccount);
  }

  useEffect(() => {
    refreshAuth().finally(() => setLoading(false));
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      hasAccount,
      loading,
      refreshAuth,
      signIn: async (email, password) => {
        setUser(await signInService(email, password));
        setHasAccount(true);
      },
      signUp: async (name, email, password) => {
        setUser(await signUpService(name, email, password));
        setHasAccount(true);
      },
      signInWithProvider: async (provider) => {
        setUser(await signInWithProviderService(provider));
        setHasAccount(true);
      },
      signOut: async () => {
        await signOutService();
        setUser(null);
        setHasAccount(true);
      }
    }),
    [hasAccount, loading, user]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const value = useContext(AuthContext);
  if (!value) {
    throw new Error('useAuth must be used inside AuthProvider');
  }

  return value;
}

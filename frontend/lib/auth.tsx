'use client';

import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';
import { api, ApiError, clearSession, getToken, setSession } from './api';
import { draftKey, forget, keep, kept } from './keep';
import type { User } from './types';

const USER_KEY = 'supremo_user';

interface AuthState {
  user: User | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<void>;
  register: (b: { name: string; email: string; password: string; slug: string }) => Promise<void>;
  logout: () => void;
  setUser: (u: User | null) => void;
}

const AuthContext = createContext<AuthState | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUserState] = useState<User | null>(null);
  const setUser = useCallback((u: User | null) => {
    setUserState(u);
    if (u) keep(USER_KEY, u);
    else forget(USER_KEY);
  }, []);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!getToken()) {
      setLoading(false);
      return;
    }
    // Show the last known account at once, then check it.
    const known = kept<User>(USER_KEY);
    if (known) {
      setUserState(known);
      setLoading(false);
    }
    api
      .me()
      .then((r) => setUser(r.user))
      .catch((e) => {
        // Only a refused session signs someone out. A bad connection doesn't.
        if (!(e instanceof ApiError) || e.status !== 401) return;
        clearSession();
        setUser(null);
      })
      .finally(() => setLoading(false));
  }, [setUser]);

  const login = useCallback(async (email: string, password: string) => {
    const s = await api.login(email, password);
    setSession(s);
    setUser(s.user);
  }, [setUser]);

  const register = useCallback(async (b: { name: string; email: string; password: string; slug: string }) => {
    const s = await api.register(b);
    setSession(s);
    setUser(s.user);
  }, [setUser]);

  const logout = useCallback(() => {
    clearSession();
    if (user) forget(draftKey(user.id));
    setUser(null);
    window.location.href = '/login';
  }, [user, setUser]);

  return (
    <AuthContext.Provider value={{ user, loading, login, register, logout, setUser }}>{children}</AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}

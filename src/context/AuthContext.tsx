import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { api } from '../services/api';
import { refreshSocketAuth } from '../services/socket';
import { useSettings } from './SettingsContext';
import type { UserProfile } from '../types/chess';

const TOKEN_KEY = 'chess_arena_token';
const USER_CACHE_KEY = 'chess_arena_user_cache';

function readCachedUser(): UserProfile | null {
  try {
    const token = localStorage.getItem(TOKEN_KEY);
    if (!token) return null;
    const raw = localStorage.getItem(USER_CACHE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as UserProfile;
    return parsed && typeof parsed.id === 'string' ? parsed : null;
  } catch {
    return null;
  }
}

function writeCachedUser(user: UserProfile | null): void {
  try {
    if (user) {
      localStorage.setItem(USER_CACHE_KEY, JSON.stringify(user));
    } else {
      localStorage.removeItem(USER_CACHE_KEY);
    }
  } catch {
    // Ignore storage quota errors
  }
}

interface AuthContextValue {
  user: UserProfile | null;
  loading: boolean;
  isAuthenticated: boolean;
  login: (identifier: string, password: string, rememberMe?: boolean) => Promise<UserProfile>;
  register: (payload: {
    fullName?: string;
    username: string;
    email: string;
    password: string;
    profilePicture?: string;
  }) => Promise<{
    user: UserProfile;
    onboardingMessage?: string;
    emailConfigured?: boolean;
    emailSent?: boolean;
  }>;
  completeOAuthLogin: (payload: { token: string; user: UserProfile }) => UserProfile;
  logout: () => void;
  refreshUser: () => Promise<void>;
  setUser: React.Dispatch<React.SetStateAction<UserProfile | null>>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUserState] = useState<UserProfile | null>(() => readCachedUser());
  const [loading, setLoading] = useState<boolean>(() => {
    const token = localStorage.getItem(TOKEN_KEY);
    if (!token) return false;
    return !readCachedUser();
  });
  const { hydrateFromUser } = useSettings();

  const setUser = useCallback<React.Dispatch<React.SetStateAction<UserProfile | null>>>(
    (action) => {
      setUserState((prev) => {
        const next = typeof action === 'function' ? action(prev) : action;
        writeCachedUser(next);
        return next;
      });
    },
    []
  );

  const refreshUser = useCallback(async () => {
    const token = localStorage.getItem(TOKEN_KEY);
    if (!token) {
      writeCachedUser(null);
      setUserState(null);
      setLoading(false);
      return;
    }
    try {
      const res = await api.me();
      if (res.token) {
        localStorage.setItem(TOKEN_KEY, res.token);
      }
      writeCachedUser(res.user);
      setUserState(res.user);
      if (res.user.preferences) hydrateFromUser(res.user.preferences);
    } catch (err) {
      const status = (err as { status?: number } | null)?.status;
      if (status === 401 || status === 404) {
        localStorage.removeItem(TOKEN_KEY);
        writeCachedUser(null);
        setUserState(null);
      }
    } finally {
      setLoading(false);
    }
  }, [hydrateFromUser]);

  useEffect(() => {
    refreshUser();
  }, [refreshUser]);

  const login = useCallback(
    async (identifier: string, password: string) => {
      const res = await api.login({ identifier, password });
      localStorage.setItem(TOKEN_KEY, res.token);
      writeCachedUser(res.user);
      setUserState(res.user);
      if (res.user.preferences) hydrateFromUser(res.user.preferences);
      refreshSocketAuth();
      return res.user;
    },
    [hydrateFromUser]
  );

  const register = useCallback(
    async (payload: {
      fullName?: string;
      username: string;
      email: string;
      password: string;
      profilePicture?: string;
    }) => {
      const res = await api.register(payload);
      localStorage.setItem(TOKEN_KEY, res.token);
      writeCachedUser(res.user);
      setUserState(res.user);
      if (res.user.preferences) hydrateFromUser(res.user.preferences);
      refreshSocketAuth();
      return {
        user: res.user,
        onboardingMessage: res.onboardingMessage,
        emailConfigured: res.emailConfigured,
        emailSent: res.emailSent,
      };
    },
    [hydrateFromUser]
  );

  const completeOAuthLogin = useCallback(
    (payload: { token: string; user: UserProfile }) => {
      localStorage.setItem(TOKEN_KEY, payload.token);
      writeCachedUser(payload.user);
      setUserState(payload.user);
      if (payload.user.preferences) hydrateFromUser(payload.user.preferences);
      refreshSocketAuth();
      return payload.user;
    },
    [hydrateFromUser]
  );

  const logout = useCallback(() => {
    localStorage.removeItem(TOKEN_KEY);
    writeCachedUser(null);
    setUserState(null);
    refreshSocketAuth();
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        isAuthenticated: Boolean(user),
        login,
        register,
        completeOAuthLogin,
        logout,
        refreshUser,
        setUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}

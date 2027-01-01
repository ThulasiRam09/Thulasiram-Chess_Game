import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { api } from '../services/api';
import { refreshSocketAuth } from '../services/socket';
import { useSettings } from './SettingsContext';
import type { UserProfile } from '../types/chess';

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
  const [user, setUser] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const { hydrateFromUser } = useSettings();

  const refreshUser = useCallback(async () => {
    const token = localStorage.getItem('chess_arena_token');
    if (!token) {
      setUser(null);
      setLoading(false);
      return;
    }
    try {
      const res = await api.me();
      setUser(res.user);
      if (res.user.preferences) hydrateFromUser(res.user.preferences);
    } catch (err) {
      const status = (err as { status?: number } | null)?.status;
      if (status === 401 || status === 404) {
        localStorage.removeItem('chess_arena_token');
        setUser(null);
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
      localStorage.setItem('chess_arena_token', res.token);
      setUser(res.user);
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
      localStorage.setItem('chess_arena_token', res.token);
      setUser(res.user);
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
      localStorage.setItem('chess_arena_token', payload.token);
      setUser(payload.user);
      if (payload.user.preferences) hydrateFromUser(payload.user.preferences);
      refreshSocketAuth();
      return payload.user;
    },
    [hydrateFromUser]
  );

  const logout = useCallback(() => {
    localStorage.removeItem('chess_arena_token');
    setUser(null);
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

import type {
  LeaderboardEntry,
  MatchHistoryItem,
  PlatformStats,
  UserPreferences,
  UserProfile,
} from '../types/chess';

const API_BASE =
  (import.meta.env.VITE_API_URL ? `${import.meta.env.VITE_API_URL.replace(/\/$/, '')}/api` : '/api');

export function getBackendOrigin(): string {
  const raw = (import.meta.env.VITE_API_URL || '').trim().replace(/\/+$/, '');
  if (/^https?:\/\//i.test(raw)) {
    return raw.replace(/\/api$/i, '');
  }
  return typeof window !== 'undefined' ? window.location.origin : '';
}

export interface AuthProvidersResponse {
  google: {
    configured: boolean;
    authorizationUrl: string;
  };
  email: {
    configured: boolean;
    provider: string;
  };
}

export function sanitizeNextPath(raw?: string | null): string {
  if (!raw) return '';
  const trimmed = raw.trim();
  return trimmed.startsWith('/') && !trimmed.startsWith('//') ? trimmed : '';
}

export async function resolveGoogleOAuthUrl(
  cachedProviders?: AuthProvidersResponse | null,
  nextPath?: string
): Promise<{
  ok: boolean;
  providers: AuthProvidersResponse | null;
  url?: string;
  error?: string;
}> {
  let providers = cachedProviders ?? null;
  if (!providers) {
    try {
      providers = await api.getOAuthProviders();
    } catch {
      providers = null;
    }
  }

  if (providers && providers.google && providers.google.configured === false) {
    return {
      ok: false,
      providers,
      error:
        'Google Sign-In is not configured on this server yet. Add GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET in your environment variables.',
    };
  }

  const authPath = providers?.google?.authorizationUrl || '/api/auth/google';
  const safeNext = sanitizeNextPath(nextPath);
  const query = safeNext ? `?next=${encodeURIComponent(safeNext)}` : '';
  return {
    ok: true,
    providers,
    url: `${getBackendOrigin()}${authPath}${query}`,
  };
}

function getAuthHeaders(): HeadersInit {
  const token = localStorage.getItem('chess_arena_token');
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
  };
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }
  return headers;
}

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const res = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers: {
      ...getAuthHeaders(),
      ...(options.headers || {}),
    },
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const err = new Error(data.error || `Request failed (${res.status})`) as Error & {
      status?: number;
    };
    err.status = res.status;
    throw err;
  }
  return data as T;
}

export const api = {
  register: (payload: {
    fullName?: string;
    username: string;
    email: string;
    password: string;
    profilePicture?: string;
  }) =>
    request<{
      token: string;
      user: UserProfile;
      onboardingMessage?: string;
      emailConfigured?: boolean;
      emailSent?: boolean;
    }>('/auth/register', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  login: (payload: { identifier?: string; email?: string; password: string }) =>
    request<{ token: string; user: UserProfile }>('/auth/login', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  getOAuthProviders: () => request<AuthProvidersResponse>('/auth/providers'),

  exchangeOAuthCode: (code: string) =>
    request<{
      token: string;
      user: UserProfile;
      isNewUser: boolean;
      authMethod: 'google';
      onboardingMessage?: string;
      emailConfigured?: boolean;
      emailSent?: boolean;
      nextPath?: string;
    }>(`/auth/oauth2/success?code=${encodeURIComponent(code)}`),

  me: () => request<{ user: UserProfile; token?: string }>('/auth/me'),

  getProfile: () =>
    request<{ user: UserProfile; history: MatchHistoryItem[] }>('/users/profile'),

  updateProfile: (payload: {
    username?: string;
    profilePicture?: string;
    bio?: string;
  }) =>
    request<{ user: UserProfile }>('/users/profile', {
      method: 'PUT',
      body: JSON.stringify(payload),
    }),

  getPreferences: () =>
    request<{ preferences: UserPreferences }>('/users/preferences'),

  updatePreferences: (payload: Partial<UserPreferences>) =>
    request<{ preferences: UserPreferences }>('/users/preferences', {
      method: 'PUT',
      body: JSON.stringify(payload),
    }),

  getGameById: (gameId: string) =>
    request<{
      game: {
        id: string;
        whiteName: string;
        blackName: string;
        gameMode: string;
        difficulty: string | null;
        timeControl: string;
        finalFen: string;
        pgn: string;
        winner: string | null;
        resultReason: string;
        totalMoves: number;
        durationSeconds: number;
        date: string;
        moves: Array<{ moveNumber: number; from: string; to: string; san: string; fen: string }>;
      };
    }>(`/games/${encodeURIComponent(gameId)}`),

  getLeaderboard: (period: 'daily' | 'weekly' | 'all-time') =>
    request<{ period: string; entries: LeaderboardEntry[] }>(
      `/users/leaderboard?period=${encodeURIComponent(period)}`
    ),

  getPlatformStats: () => request<PlatformStats>('/games/stats'),

  checkRoom: (roomCode: string) =>
    request<{
      valid: boolean;
      error?: string;
      room?: { roomCode: string; timeControl: string; status: string; hostName: string };
    }>(`/games/rooms/${encodeURIComponent(roomCode)}`),

  recordComputerGame: (payload: {
    playerColor: 'white' | 'black';
    difficulty: string;
    timeControl: string;
    winner: 'white' | 'black' | 'draw';
    resultReason: string;
    totalMoves: number;
    durationSeconds: number;
    finalFen: string;
    pgn: string;
    moves: Array<{ moveNumber: number; from: string; to: string; san: string; fen: string }>;
  }) =>
    request<{
      gameId: string;
      ratingUpdate: { newRating: number; ratingDelta: number } | null;
    }>('/games/computer', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
};

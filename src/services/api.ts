import type {
  LeaderboardEntry,
  MatchHistoryItem,
  PlatformStats,
  UserPreferences,
  UserProfile,
} from '../types/chess';

const API_BASE =
  (import.meta.env.VITE_API_URL ? `${import.meta.env.VITE_API_URL.replace(/\/$/, '')}/api` : '/api');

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
    throw new Error(data.error || `Request failed (${res.status})`);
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
    request<{ token: string; user: UserProfile }>('/auth/register', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  login: (payload: { identifier?: string; email?: string; password: string }) =>
    request<{ token: string; user: UserProfile }>('/auth/login', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  me: () => request<{ user: UserProfile }>('/auth/me'),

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

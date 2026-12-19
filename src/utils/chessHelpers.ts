import { Chess } from 'chess.js';
import type { BoardThemeId, DifficultyLevel, TimeControlKey } from '../types/chess';

export const PIECE_VALUES: Record<string, number> = {
  p: 1,
  n: 3,
  b: 3,
  r: 5,
  q: 9,
  k: 0,
};

export const INITIAL_COUNTS: Record<string, number> = {
  p: 8,
  n: 2,
  b: 2,
  r: 2,
  q: 1,
};

export function getCapturedPieces(fen: string): {
  capturedByWhite: string[];
  capturedByBlack: string[];
  whiteAdvantage: number;
} {
  const chess = new Chess(fen);
  const board = chess.board();
  const whiteOnBoard: Record<string, number> = { p: 0, n: 0, b: 0, r: 0, q: 0 };
  const blackOnBoard: Record<string, number> = { p: 0, n: 0, b: 0, r: 0, q: 0 };

  for (const row of board) {
    for (const sq of row) {
      if (!sq || sq.type === 'k') continue;
      if (sq.color === 'w') whiteOnBoard[sq.type] += 1;
      else blackOnBoard[sq.type] += 1;
    }
  }

  const order = ['q', 'r', 'b', 'n', 'p'];
  const capturedByWhite: string[] = [];
  const capturedByBlack: string[] = [];
  let whiteMaterial = 0;
  let blackMaterial = 0;

  for (const type of order) {
    whiteMaterial += whiteOnBoard[type] * PIECE_VALUES[type];
    blackMaterial += blackOnBoard[type] * PIECE_VALUES[type];

    const missingBlack = Math.max(0, INITIAL_COUNTS[type] - blackOnBoard[type]);
    for (let i = 0; i < missingBlack; i++) capturedByWhite.push(type);

    const missingWhite = Math.max(0, INITIAL_COUNTS[type] - whiteOnBoard[type]);
    for (let i = 0; i < missingWhite; i++) capturedByBlack.push(type);
  }

  return {
    capturedByWhite,
    capturedByBlack,
    whiteAdvantage: whiteMaterial - blackMaterial,
  };
}

export function formatClock(ms: number | null): string {
  if (ms === null) return '∞';
  const totalSeconds = Math.max(0, Math.ceil(ms / 1000));
  const mins = Math.floor(totalSeconds / 60);
  const secs = totalSeconds % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function formatDuration(seconds: number): string {
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  if (mins === 0) return `${secs}s`;
  return `${mins}m ${secs}s`;
}

export const TIME_CONTROLS: Array<{
  key: TimeControlKey;
  label: string;
  subtitle: string;
  initialMs: number | null;
}> = [
  { key: '1+0', label: 'Bullet', subtitle: '1 minute', initialMs: 60 * 1000 },
  { key: '3+0', label: 'Blitz', subtitle: '3 minutes', initialMs: 3 * 60 * 1000 },
  { key: '10+0', label: 'Rapid', subtitle: '10 minutes', initialMs: 10 * 60 * 1000 },
  { key: '30+0', label: 'Classical', subtitle: '30 minutes', initialMs: 30 * 60 * 1000 },
  { key: 'unlimited', label: 'Unlimited', subtitle: 'No clock', initialMs: null },
];

export const DIFFICULTY_META: Record<
  DifficultyLevel,
  { label: string; rating: number; description: string; accent: string }
> = {
  beginner: {
    label: 'Beginner',
    rating: 650,
    description: 'Relaxed pace, ideal for learning rules and openings.',
    accent: 'text-emerald-300 border-emerald-400/30 bg-emerald-500/10',
  },
  easy: {
    label: 'Easy',
    rating: 950,
    description: 'Spots basic captures while leaving tactical openings.',
    accent: 'text-cyan-300 border-cyan-400/30 bg-cyan-500/10',
  },
  medium: {
    label: 'Medium',
    rating: 1350,
    description: 'Balanced club-level play with solid positional vision.',
    accent: 'text-sky-300 border-sky-400/30 bg-sky-500/10',
  },
  hard: {
    label: 'Hard',
    rating: 1750,
    description: 'Sharp tactical calculation and strong endgame technique.',
    accent: 'text-violet-300 border-violet-400/30 bg-violet-500/10',
  },
  expert: {
    label: 'Expert',
    rating: 2200,
    description: 'Deep Stockfish NNUE search for master-level tests.',
    accent: 'text-fuchsia-300 border-fuchsia-400/30 bg-fuchsia-500/10',
  },
};

export interface BoardTheme {
  id: BoardThemeId;
  name: string;
  lightSquare: string;
  darkSquare: string;
  coordOnLight: string;
  coordOnDark: string;
  lastMoveOverlay: string;
  selectedOverlay: string;
  ringGlow: string;
}

export const BOARD_THEMES: Record<BoardThemeId, BoardTheme> = {
  sapphire: {
    id: 'sapphire',
    name: 'Astral Sapphire',
    lightSquare: '#DCE7F7',
    darkSquare: '#394B7A',
    coordOnLight: '#334155',
    coordOnDark: '#CBD5E1',
    lastMoveOverlay: 'rgba(56, 189, 248, 0.38)',
    selectedOverlay: 'rgba(139, 92, 246, 0.52)',
    ringGlow: '0 0 42px rgba(56, 189, 248, 0.16), 0 0 80px rgba(139, 92, 246, 0.14)',
  },
  emerald: {
    id: 'emerald',
    name: 'Emerald Nebula',
    lightSquare: '#D7EFE8',
    darkSquare: '#1F635E',
    coordOnLight: '#1E4D4A',
    coordOnDark: '#BDE4DA',
    lastMoveOverlay: 'rgba(52, 211, 153, 0.42)',
    selectedOverlay: 'rgba(34, 211, 238, 0.48)',
    ringGlow: '0 0 42px rgba(52, 211, 153, 0.18), 0 0 80px rgba(34, 211, 238, 0.12)',
  },
  amethyst: {
    id: 'amethyst',
    name: 'Royal Amethyst',
    lightSquare: '#E6E0F8',
    darkSquare: '#523A82',
    coordOnLight: '#432D6D',
    coordOnDark: '#D8CEF2',
    lastMoveOverlay: 'rgba(167, 139, 250, 0.45)',
    selectedOverlay: 'rgba(56, 189, 248, 0.48)',
    ringGlow: '0 0 42px rgba(139, 92, 246, 0.24), 0 0 80px rgba(56, 189, 248, 0.12)',
  },
  walnut: {
    id: 'walnut',
    name: 'Tournament Walnut',
    lightSquare: '#ECDCC8',
    darkSquare: '#7F5943',
    coordOnLight: '#5C3D2E',
    coordOnDark: '#EEDCC7',
    lastMoveOverlay: 'rgba(250, 204, 21, 0.36)',
    selectedOverlay: 'rgba(139, 92, 246, 0.42)',
    ringGlow: '0 0 42px rgba(245, 158, 11, 0.14), 0 0 70px rgba(139, 92, 246, 0.12)',
  },
};

export const AVATAR_PRESETS: Array<{
  id: string;
  label: string;
  gradient: string;
  symbol: string;
}> = [
  { id: 'knight-violet', label: 'Astral Knight', gradient: 'from-violet-500 to-indigo-600', symbol: '♞' },
  { id: 'knight-cyan', label: 'Cyber Knight', gradient: 'from-sky-400 to-cyan-500', symbol: '♘' },
  { id: 'queen-aurora', label: 'Aurora Queen', gradient: 'from-fuchsia-500 to-violet-600', symbol: '♛' },
  { id: 'king-emerald', label: 'Emerald King', gradient: 'from-emerald-400 to-teal-600', symbol: '♚' },
  { id: 'rook-cobalt', label: 'Iron Rook', gradient: 'from-blue-500 to-indigo-700', symbol: '♜' },
  { id: 'bishop-amber', label: 'Solar Bishop', gradient: 'from-amber-400 to-orange-600', symbol: '♝' },
];

export function getAvatarPreset(id?: string) {
  return AVATAR_PRESETS.find((a) => a.id === id) || AVATAR_PRESETS[0];
}

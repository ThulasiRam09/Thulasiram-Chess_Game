import { Chess } from 'chess.js';
import type {
  BoardThemeId,
  CustomThemeColors,
  DifficultyLevel,
  PieceThemeId,
  TimeControlKey,
} from '../types/chess';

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
  subtitle: string;
  lightSquare: string;
  darkSquare: string;
  coordOnLight: string;
  coordOnDark: string;
  lastMoveOverlay: string;
  selectedOverlay: string;
  ringGlow: string;
}

export const BOARD_THEMES: Record<Exclude<BoardThemeId, 'custom'>, BoardTheme> = {
  classic: {
    id: 'classic',
    name: 'Classic',
    subtitle: 'Ivory & dark brown',
    lightSquare: '#F0DFC2',
    darkSquare: '#6E4731',
    coordOnLight: '#5C3A26',
    coordOnDark: '#F0DFC2',
    lastMoveOverlay: 'rgba(250, 204, 21, 0.36)',
    selectedOverlay: 'rgba(139, 92, 246, 0.45)',
    ringGlow: '0 0 42px rgba(217, 155, 82, 0.18), 0 0 70px rgba(139, 92, 246, 0.1)',
  },
  ocean: {
    id: 'ocean',
    name: 'Ocean',
    subtitle: 'Light blue & deep navy',
    lightSquare: '#CFE4FA',
    darkSquare: '#234173',
    coordOnLight: '#1E3A5F',
    coordOnDark: '#CFE4FA',
    lastMoveOverlay: 'rgba(56, 189, 248, 0.42)',
    selectedOverlay: 'rgba(139, 92, 246, 0.5)',
    ringGlow: '0 0 42px rgba(56, 189, 248, 0.22), 0 0 80px rgba(35, 65, 115, 0.35)',
  },
  emerald: {
    id: 'emerald',
    name: 'Emerald',
    subtitle: 'Mint green & forest green',
    lightSquare: '#C8EEDB',
    darkSquare: '#1F5C45',
    coordOnLight: '#174735',
    coordOnDark: '#C8EEDB',
    lastMoveOverlay: 'rgba(52, 211, 153, 0.42)',
    selectedOverlay: 'rgba(34, 211, 238, 0.46)',
    ringGlow: '0 0 42px rgba(52, 211, 153, 0.22), 0 0 80px rgba(16, 185, 129, 0.14)',
  },
  sunset: {
    id: 'sunset',
    name: 'Sunset',
    subtitle: 'Peach & burnt orange',
    lightSquare: '#FADAC1',
    darkSquare: '#B45328',
    coordOnLight: '#7C3216',
    coordOnDark: '#FADAC1',
    lastMoveOverlay: 'rgba(251, 191, 36, 0.42)',
    selectedOverlay: 'rgba(168, 85, 247, 0.45)',
    ringGlow: '0 0 42px rgba(249, 115, 22, 0.24), 0 0 75px rgba(251, 146, 60, 0.16)',
  },
  'purple-dream': {
    id: 'purple-dream',
    name: 'Purple Dream',
    subtitle: 'Lavender & deep purple',
    lightSquare: '#E4DCF7',
    darkSquare: '#4B2F7D',
    coordOnLight: '#3B2266',
    coordOnDark: '#E4DCF7',
    lastMoveOverlay: 'rgba(192, 132, 252, 0.44)',
    selectedOverlay: 'rgba(56, 189, 248, 0.48)',
    ringGlow: '0 0 44px rgba(139, 92, 246, 0.28), 0 0 80px rgba(168, 85, 247, 0.18)',
  },
  midnight: {
    id: 'midnight',
    name: 'Midnight',
    subtitle: 'Light grey & charcoal',
    lightSquare: '#CBD5E1',
    darkSquare: '#2D3748',
    coordOnLight: '#1E293B',
    coordOnDark: '#CBD5E1',
    lastMoveOverlay: 'rgba(56, 189, 248, 0.36)',
    selectedOverlay: 'rgba(139, 92, 246, 0.48)',
    ringGlow: '0 0 42px rgba(148, 163, 184, 0.18), 0 0 80px rgba(15, 23, 42, 0.5)',
  },
  rose: {
    id: 'rose',
    name: 'Rose',
    subtitle: 'Soft pink & burgundy',
    lightSquare: '#F8D7E1',
    darkSquare: '#7C2845',
    coordOnLight: '#5C1B32',
    coordOnDark: '#F8D7E1',
    lastMoveOverlay: 'rgba(244, 114, 182, 0.42)',
    selectedOverlay: 'rgba(56, 189, 248, 0.46)',
    ringGlow: '0 0 42px rgba(244, 63, 94, 0.22), 0 0 80px rgba(190, 24, 93, 0.18)',
  },
  neon: {
    id: 'neon',
    name: 'Neon',
    subtitle: 'Electric cyan & dark violet',
    lightSquare: '#67E8F9',
    darkSquare: '#2E1065',
    coordOnLight: '#1E1B4B',
    coordOnDark: '#A5F3FC',
    lastMoveOverlay: 'rgba(52, 211, 153, 0.48)',
    selectedOverlay: 'rgba(244, 114, 182, 0.55)',
    ringGlow: '0 0 46px rgba(34, 211, 238, 0.28), 0 0 84px rgba(139, 92, 246, 0.28)',
  },
};

export interface PieceTheme {
  id: Exclude<PieceThemeId, 'custom'>;
  name: string;
  lightFill: string;
  lightStroke: string;
  darkFill: string;
  darkStroke: string;
}

export const PIECE_THEMES: Record<Exclude<PieceThemeId, 'custom'>, PieceTheme> = {
  'ivory-charcoal': {
    id: 'ivory-charcoal',
    name: 'Ivory & Charcoal',
    lightFill: '#F8FAFC',
    lightStroke: '#0F172A',
    darkFill: '#1E293B',
    darkStroke: '#E2E8F0',
  },
  'gold-silver': {
    id: 'gold-silver',
    name: 'Gold & Silver',
    lightFill: '#FACC15',
    lightStroke: '#422006',
    darkFill: '#94A3B8',
    darkStroke: '#0F172A',
  },
  'blue-white': {
    id: 'blue-white',
    name: 'Blue & White',
    lightFill: '#FFFFFF',
    lightStroke: '#1E3A8A',
    darkFill: '#1D4ED8',
    darkStroke: '#E0F2FE',
  },
  'red-black': {
    id: 'red-black',
    name: 'Red & Black',
    lightFill: '#F43F5E',
    lightStroke: '#1F040C',
    darkFill: '#111827',
    darkStroke: '#FDA4AF',
  },
  'purple-cyan': {
    id: 'purple-cyan',
    name: 'Purple & Cyan',
    lightFill: '#22D3EE',
    lightStroke: '#083344',
    darkFill: '#7C3AED',
    darkStroke: '#ECFEFF',
  },
  'emerald-ivory': {
    id: 'emerald-ivory',
    name: 'Emerald & Ivory',
    lightFill: '#FEF9EE',
    lightStroke: '#064E3B',
    darkFill: '#059669',
    darkStroke: '#ECFDF5',
  },
};

export const DEFAULT_CUSTOM_COLORS: CustomThemeColors = {
  lightSquare: '#CFE4FA',
  darkSquare: '#234173',
  lightPiece: '#F8FAFC',
  darkPiece: '#1E293B',
};

export function isLightHex(hex: string): boolean {
  const clean = hex.replace('#', '');
  if (clean.length !== 6) return true;
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  const luma = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  return luma > 0.54;
}

export function resolveBoardTheme(
  boardThemeId: BoardThemeId,
  customColors?: Partial<CustomThemeColors>
): BoardTheme {
  if (boardThemeId === 'custom') {
    const lightSq = customColors?.lightSquare || DEFAULT_CUSTOM_COLORS.lightSquare;
    const darkSq = customColors?.darkSquare || DEFAULT_CUSTOM_COLORS.darkSquare;
    return {
      id: 'custom',
      name: 'Custom',
      subtitle: 'Custom colors',
      lightSquare: lightSq,
      darkSquare: darkSq,
      coordOnLight: isLightHex(lightSq) ? '#1E293B' : '#F8FAFC',
      coordOnDark: isLightHex(darkSq) ? '#1E293B' : '#F8FAFC',
      lastMoveOverlay: 'rgba(56, 189, 248, 0.38)',
      selectedOverlay: 'rgba(139, 92, 246, 0.5)',
      ringGlow: '0 0 42px rgba(139, 92, 246, 0.22), 0 0 70px rgba(56, 189, 248, 0.18)',
    };
  }
  return BOARD_THEMES[boardThemeId] || BOARD_THEMES.ocean;
}

export function resolvePieceColors(
  pieceThemeId: PieceThemeId,
  customColors?: Partial<CustomThemeColors>
): { lightFill: string; lightStroke: string; darkFill: string; darkStroke: string; name: string } {
  if (pieceThemeId === 'custom') {
    const lightFill = customColors?.lightPiece || DEFAULT_CUSTOM_COLORS.lightPiece;
    const darkFill = customColors?.darkPiece || DEFAULT_CUSTOM_COLORS.darkPiece;
    return {
      name: 'Custom',
      lightFill,
      lightStroke: isLightHex(lightFill) ? '#0F172A' : '#F8FAFC',
      darkFill,
      darkStroke: isLightHex(darkFill) ? '#0F172A' : '#F8FAFC',
    };
  }
  return PIECE_THEMES[pieceThemeId] || PIECE_THEMES['ivory-charcoal'];
}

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

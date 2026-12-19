import React, { createContext, useCallback, useContext, useState } from 'react';
import type {
  BoardThemeId,
  CustomThemeColors,
  PieceThemeId,
  PlayerSide,
  TimeControlKey,
  UserPreferences,
} from '../types/chess';
import { DEFAULT_CUSTOM_COLORS } from '../utils/chessHelpers';
import { soundManager } from '../utils/soundManager';
import { api } from '../services/api';

interface SettingsContextValue {
  boardTheme: BoardThemeId;
  setBoardTheme: (theme: BoardThemeId) => void;
  pieceTheme: PieceThemeId;
  setPieceTheme: (theme: PieceThemeId) => void;
  customColors: CustomThemeColors;
  setCustomColors: (colors: CustomThemeColors) => void;
  soundEnabled: boolean;
  toggleSound: () => void;
  soundVolume: number;
  setSoundVolume: (vol: number) => void;
  animationsEnabled: boolean;
  setAnimationsEnabled: (val: boolean) => void;
  showCoordinates: boolean;
  setShowCoordinates: (val: boolean) => void;
  showLegalMoves: boolean;
  setShowLegalMoves: (val: boolean) => void;
  defaultTimeControl: TimeControlKey;
  setDefaultTimeControl: (tc: TimeControlKey) => void;
  preferredOrientation: PlayerSide;
  setPreferredOrientation: (side: PlayerSide) => void;
  isSettingsOpen: boolean;
  setIsSettingsOpen: (val: boolean) => void;
  applyThemePreferences: (
    next: {
      boardTheme: BoardThemeId;
      pieceTheme: PieceThemeId;
      customColors: CustomThemeColors;
    },
    saveRemote?: boolean
  ) => Promise<void>;
  resetThemeToDefault: (saveRemote?: boolean) => Promise<void>;
  hydrateFromUser: (prefs?: UserPreferences) => void;
}

const VALID_BOARD_THEMES: BoardThemeId[] = [
  'classic',
  'ocean',
  'emerald',
  'sunset',
  'purple-dream',
  'midnight',
  'rose',
  'neon',
  'custom',
];

const VALID_PIECE_THEMES: PieceThemeId[] = [
  'ivory-charcoal',
  'gold-silver',
  'blue-white',
  'red-black',
  'purple-cyan',
  'emerald-ivory',
  'custom',
];

const SettingsContext = createContext<SettingsContextValue | undefined>(undefined);

export function SettingsProvider({ children }: { children: React.ReactNode }) {
  const [boardTheme, setBoardThemeState] = useState<BoardThemeId>(() => {
    const saved = localStorage.getItem('chess_arena_board_theme') as BoardThemeId | null;
    if (saved && VALID_BOARD_THEMES.includes(saved)) return saved;
    return 'ocean';
  });

  const [pieceTheme, setPieceThemeState] = useState<PieceThemeId>(() => {
    const saved = localStorage.getItem('chess_arena_piece_theme') as PieceThemeId | null;
    if (saved && VALID_PIECE_THEMES.includes(saved)) return saved;
    return 'ivory-charcoal';
  });

  const [customColors, setCustomColorsState] = useState<CustomThemeColors>(() => {
    try {
      const saved = localStorage.getItem('chess_arena_custom_colors');
      if (saved) {
        return { ...DEFAULT_CUSTOM_COLORS, ...JSON.parse(saved) };
      }
    } catch {
      // Ignore
    }
    return DEFAULT_CUSTOM_COLORS;
  });

  const [soundEnabled, setSoundEnabled] = useState(() => soundManager.isEnabled());
  const [soundVolume, setSoundVolumeState] = useState(() => soundManager.getVolume());
  const [animationsEnabled, setAnimationsEnabledState] = useState(() => {
    const saved = localStorage.getItem('chess_arena_animations');
    return saved === null ? true : saved === 'true';
  });
  const [showCoordinates, setShowCoordinatesState] = useState(() => {
    const saved = localStorage.getItem('chess_arena_coords');
    return saved === null ? true : saved === 'true';
  });
  const [showLegalMoves, setShowLegalMovesState] = useState(() => {
    const saved = localStorage.getItem('chess_arena_legal_moves');
    return saved === null ? true : saved === 'true';
  });
  const [defaultTimeControl, setDefaultTimeControlState] = useState<TimeControlKey>(() => {
    const saved = localStorage.getItem('chess_arena_default_tc') as TimeControlKey | null;
    if (saved === '1+0' || saved === '3+0' || saved === '10+0' || saved === '30+0' || saved === 'unlimited') {
      return saved;
    }
    return '10+0';
  });
  const [preferredOrientation, setPreferredOrientationState] = useState<PlayerSide>(() => {
    const saved = localStorage.getItem('chess_arena_pref_orientation');
    return saved === 'black' ? 'black' : 'white';
  });
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);

  const syncRemote = useCallback(async (patch: Partial<UserPreferences>) => {
    if (!localStorage.getItem('chess_arena_token')) return;
    try {
      await api.updatePreferences(patch);
    } catch {
      // Non-blocking fallback to localStorage
    }
  }, []);

  const setBoardTheme = (theme: BoardThemeId) => {
    setBoardThemeState(theme);
    localStorage.setItem('chess_arena_board_theme', theme);
    syncRemote({ boardTheme: theme });
  };

  const setPieceTheme = (theme: PieceThemeId) => {
    setPieceThemeState(theme);
    localStorage.setItem('chess_arena_piece_theme', theme);
    syncRemote({ pieceTheme: theme });
  };

  const setCustomColors = (colors: CustomThemeColors) => {
    setCustomColorsState(colors);
    localStorage.setItem('chess_arena_custom_colors', JSON.stringify(colors));
    syncRemote({ customColors: colors });
  };

  const applyThemePreferences = useCallback(
    async (
      next: {
        boardTheme: BoardThemeId;
        pieceTheme: PieceThemeId;
        customColors: CustomThemeColors;
      },
      saveRemote = true
    ) => {
      setBoardThemeState(next.boardTheme);
      setPieceThemeState(next.pieceTheme);
      setCustomColorsState(next.customColors);
      localStorage.setItem('chess_arena_board_theme', next.boardTheme);
      localStorage.setItem('chess_arena_piece_theme', next.pieceTheme);
      localStorage.setItem('chess_arena_custom_colors', JSON.stringify(next.customColors));
      if (saveRemote) {
        await syncRemote({
          boardTheme: next.boardTheme,
          pieceTheme: next.pieceTheme,
          customColors: next.customColors,
        });
      }
    },
    [syncRemote]
  );

  const resetThemeToDefault = useCallback(
    async (saveRemote = true) => {
      await applyThemePreferences(
        {
          boardTheme: 'ocean',
          pieceTheme: 'ivory-charcoal',
          customColors: DEFAULT_CUSTOM_COLORS,
        },
        saveRemote
      );
    },
    [applyThemePreferences]
  );

  const toggleSound = () => {
    const next = !soundEnabled;
    setSoundEnabled(next);
    soundManager.setEnabled(next);
    if (next) soundManager.playMove();
    syncRemote({ soundEnabled: next });
  };

  const setSoundVolume = (vol: number) => {
    setSoundVolumeState(vol);
    soundManager.setVolume(vol);
  };

  const setAnimationsEnabled = (val: boolean) => {
    setAnimationsEnabledState(val);
    localStorage.setItem('chess_arena_animations', String(val));
    syncRemote({ animationsEnabled: val });
  };

  const setShowCoordinates = (val: boolean) => {
    setShowCoordinatesState(val);
    localStorage.setItem('chess_arena_coords', String(val));
  };

  const setShowLegalMoves = (val: boolean) => {
    setShowLegalMovesState(val);
    localStorage.setItem('chess_arena_legal_moves', String(val));
  };

  const setDefaultTimeControl = (tc: TimeControlKey) => {
    setDefaultTimeControlState(tc);
    localStorage.setItem('chess_arena_default_tc', tc);
    syncRemote({ defaultTimeControl: tc });
  };

  const setPreferredOrientation = (side: PlayerSide) => {
    setPreferredOrientationState(side);
    localStorage.setItem('chess_arena_pref_orientation', side);
    syncRemote({ preferredOrientation: side });
  };

  const hydrateFromUser = useCallback((prefs?: UserPreferences) => {
    if (!prefs) return;
    if (prefs.boardTheme && VALID_BOARD_THEMES.includes(prefs.boardTheme)) {
      setBoardThemeState(prefs.boardTheme);
      localStorage.setItem('chess_arena_board_theme', prefs.boardTheme);
    }
    if (prefs.pieceTheme && VALID_PIECE_THEMES.includes(prefs.pieceTheme)) {
      setPieceThemeState(prefs.pieceTheme);
      localStorage.setItem('chess_arena_piece_theme', prefs.pieceTheme);
    }
    if (prefs.customColors) {
      const merged = { ...DEFAULT_CUSTOM_COLORS, ...prefs.customColors };
      setCustomColorsState(merged);
      localStorage.setItem('chess_arena_custom_colors', JSON.stringify(merged));
    }
    if (typeof prefs.soundEnabled === 'boolean') {
      setSoundEnabled(prefs.soundEnabled);
      soundManager.setEnabled(prefs.soundEnabled);
    }
    if (typeof prefs.animationsEnabled === 'boolean') {
      setAnimationsEnabledState(prefs.animationsEnabled);
      localStorage.setItem('chess_arena_animations', String(prefs.animationsEnabled));
    }
    if (prefs.defaultTimeControl) {
      setDefaultTimeControlState(prefs.defaultTimeControl);
      localStorage.setItem('chess_arena_default_tc', prefs.defaultTimeControl);
    }
    if (prefs.preferredOrientation === 'white' || prefs.preferredOrientation === 'black') {
      setPreferredOrientationState(prefs.preferredOrientation);
      localStorage.setItem('chess_arena_pref_orientation', prefs.preferredOrientation);
    }
  }, []);

  return (
    <SettingsContext.Provider
      value={{
        boardTheme,
        setBoardTheme,
        pieceTheme,
        setPieceTheme,
        customColors,
        setCustomColors,
        soundEnabled,
        toggleSound,
        soundVolume,
        setSoundVolume,
        animationsEnabled,
        setAnimationsEnabled,
        showCoordinates,
        setShowCoordinates,
        showLegalMoves,
        setShowLegalMoves,
        defaultTimeControl,
        setDefaultTimeControl,
        preferredOrientation,
        setPreferredOrientation,
        isSettingsOpen,
        setIsSettingsOpen,
        applyThemePreferences,
        resetThemeToDefault,
        hydrateFromUser,
      }}
    >
      {children}
    </SettingsContext.Provider>
  );
}

export function useSettings() {
  const ctx = useContext(SettingsContext);
  if (!ctx) throw new Error('useSettings must be used inside SettingsProvider');
  return ctx;
}

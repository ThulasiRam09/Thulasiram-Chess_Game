import React, { createContext, useContext, useState } from 'react';
import type { BoardThemeId } from '../types/chess';
import { soundManager } from '../utils/soundManager';

interface SettingsContextValue {
  boardTheme: BoardThemeId;
  setBoardTheme: (theme: BoardThemeId) => void;
  soundEnabled: boolean;
  toggleSound: () => void;
  soundVolume: number;
  setSoundVolume: (vol: number) => void;
  showCoordinates: boolean;
  setShowCoordinates: (val: boolean) => void;
  showLegalMoves: boolean;
  setShowLegalMoves: (val: boolean) => void;
  isSettingsOpen: boolean;
  setIsSettingsOpen: (val: boolean) => void;
}

const SettingsContext = createContext<SettingsContextValue | undefined>(undefined);

export function SettingsProvider({ children }: { children: React.ReactNode }) {
  const [boardTheme, setBoardThemeState] = useState<BoardThemeId>(() => {
    const saved = localStorage.getItem('chess_arena_board_theme');
    if (saved === 'sapphire' || saved === 'emerald' || saved === 'amethyst' || saved === 'walnut') {
      return saved;
    }
    return 'sapphire';
  });

  const [soundEnabled, setSoundEnabled] = useState(() => soundManager.isEnabled());
  const [soundVolume, setSoundVolumeState] = useState(() => soundManager.getVolume());
  const [showCoordinates, setShowCoordinatesState] = useState(() => {
    const saved = localStorage.getItem('chess_arena_coords');
    return saved === null ? true : saved === 'true';
  });
  const [showLegalMoves, setShowLegalMovesState] = useState(() => {
    const saved = localStorage.getItem('chess_arena_legal_moves');
    return saved === null ? true : saved === 'true';
  });
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);

  const setBoardTheme = (theme: BoardThemeId) => {
    setBoardThemeState(theme);
    localStorage.setItem('chess_arena_board_theme', theme);
  };

  const toggleSound = () => {
    const next = !soundEnabled;
    setSoundEnabled(next);
    soundManager.setEnabled(next);
    if (next) soundManager.playMove();
  };

  const setSoundVolume = (vol: number) => {
    setSoundVolumeState(vol);
    soundManager.setVolume(vol);
  };

  const setShowCoordinates = (val: boolean) => {
    setShowCoordinatesState(val);
    localStorage.setItem('chess_arena_coords', String(val));
  };

  const setShowLegalMoves = (val: boolean) => {
    setShowLegalMovesState(val);
    localStorage.setItem('chess_arena_legal_moves', String(val));
  };

  return (
    <SettingsContext.Provider
      value={{
        boardTheme,
        setBoardTheme,
        soundEnabled,
        toggleSound,
        soundVolume,
        setSoundVolume,
        showCoordinates,
        setShowCoordinates,
        showLegalMoves,
        setShowLegalMoves,
        isSettingsOpen,
        setIsSettingsOpen,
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

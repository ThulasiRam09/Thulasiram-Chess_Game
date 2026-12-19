import React from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Grid3X3, Sparkles, Volume2, VolumeX, X, Zap } from 'lucide-react';
import { useSettings } from '../../context/SettingsContext';
import { BoardCustomizer } from '../Customization/BoardCustomizer';

export const SettingsModal: React.FC = () => {
  const {
    isSettingsOpen,
    setIsSettingsOpen,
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
  } = useSettings();

  return (
    <AnimatePresence>
      {isSettingsOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-[65] flex items-center justify-center bg-slate-950/75 backdrop-blur-md p-4 overflow-y-auto"
          onClick={() => setIsSettingsOpen(false)}
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.94, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 8 }}
            transition={{ duration: 0.24, ease: [0.32, 0.72, 0, 1] }}
            onClick={(e) => e.stopPropagation()}
            className="glass-panel rounded-3xl p-5 sm:p-6 max-w-2xl w-full border border-white/15 shadow-2xl space-y-6 my-8"
            role="dialog"
            aria-modal="true"
            aria-label="Arena Preferences"
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-violet-500/20 border border-violet-400/30 flex items-center justify-center text-violet-300">
                  <Sparkles className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-lg font-bold text-white">Arena Customization & Settings</h3>
                  <p className="text-xs text-slate-400">
                    Board colors, piece themes, sound & display preferences
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsSettingsOpen(false)}
                className="p-2 rounded-full hover:bg-white/10 text-slate-400 hover:text-white transition-colors"
                aria-label="Close settings"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Full Live Board & Piece Customizer */}
            <BoardCustomizer onApplied={() => setIsSettingsOpen(false)} />

            <div className="border-t border-white/10 pt-5 grid sm:grid-cols-2 gap-3">
              {/* Sound Controls */}
              <div className="space-y-3 bg-white/[0.04] rounded-2xl p-3.5 border border-white/10">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    {soundEnabled ? (
                      <Volume2 className="w-4 h-4 text-cyan-300" />
                    ) : (
                      <VolumeX className="w-4 h-4 text-slate-400" />
                    )}
                    <span className="text-xs font-semibold text-white">Sound Effects</span>
                  </div>
                  <button
                    type="button"
                    onClick={toggleSound}
                    className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold transition-colors ${
                      soundEnabled
                        ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-400/40'
                        : 'bg-white/10 text-slate-400 border border-white/10'
                    }`}
                  >
                    {soundEnabled ? 'On' : 'Muted'}
                  </button>
                </div>
                <div className="flex items-center gap-2.5">
                  <input
                    type="range"
                    min={0}
                    max={1}
                    step={0.05}
                    value={soundVolume}
                    disabled={!soundEnabled}
                    onChange={(e) => setSoundVolume(Number(e.target.value))}
                    className="flex-1 accent-violet-500 cursor-pointer disabled:opacity-40"
                  />
                  <span className="text-[11px] font-mono text-slate-300 w-9 text-right">
                    {Math.round(soundVolume * 100)}%
                  </span>
                </div>
              </div>

              {/* Quick Display Toggles */}
              <div className="space-y-2">
                <button
                  type="button"
                  onClick={() => setShowCoordinates(!showCoordinates)}
                  className="w-full flex items-center justify-between px-3 py-2 rounded-xl bg-white/[0.04] border border-white/10 hover:border-white/20 text-xs"
                >
                  <span className="flex items-center gap-2 text-slate-200">
                    <Grid3X3 className="w-3.5 h-3.5 text-sky-300" />
                    Coordinates (A–H, 1–8)
                  </span>
                  <span className={showCoordinates ? 'text-cyan-300 font-semibold' : 'text-slate-500'}>
                    {showCoordinates ? 'On' : 'Off'}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => setShowLegalMoves(!showLegalMoves)}
                  className="w-full flex items-center justify-between px-3 py-2 rounded-xl bg-white/[0.04] border border-white/10 hover:border-white/20 text-xs"
                >
                  <span className="flex items-center gap-2 text-slate-200">
                    <span className="w-2.5 h-2.5 rounded-full bg-cyan-400/70 ml-0.5" />
                    Highlight Legal Moves
                  </span>
                  <span className={showLegalMoves ? 'text-cyan-300 font-semibold' : 'text-slate-500'}>
                    {showLegalMoves ? 'On' : 'Off'}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => setAnimationsEnabled(!animationsEnabled)}
                  className="w-full flex items-center justify-between px-3 py-2 rounded-xl bg-white/[0.04] border border-white/10 hover:border-white/20 text-xs"
                >
                  <span className="flex items-center gap-2 text-slate-200">
                    <Zap className="w-3.5 h-3.5 text-violet-300" />
                    Piece Animations
                  </span>
                  <span className={animationsEnabled ? 'text-cyan-300 font-semibold' : 'text-slate-500'}>
                    {animationsEnabled ? 'On' : 'Off'}
                  </span>
                </button>
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};

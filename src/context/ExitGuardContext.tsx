import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { AlertTriangle } from 'lucide-react';
import { GlassButton } from '../components/Buttons/GlassButton';

interface ExitGuardConfig {
  isActive: boolean;
  onConfirmExit?: () => void;
}

interface ExitGuardContextValue {
  setGuard: (config: ExitGuardConfig) => void;
  clearGuard: () => void;
  safeNavigate: (to: string) => void;
  isActiveGame: boolean;
}

const ExitGuardContext = createContext<ExitGuardContextValue | undefined>(undefined);

export function ExitGuardProvider({ children }: { children: React.ReactNode }) {
  const navigate = useNavigate();
  const [isActiveGame, setIsActiveGame] = useState(false);
  const [pendingDestination, setPendingDestination] = useState<string | null>(null);
  const [showDialog, setShowDialog] = useState(false);
  const onConfirmExitRef = useRef<(() => void) | undefined>(undefined);
  const historyPushedRef = useRef(false);

  const setGuard = useCallback((config: ExitGuardConfig) => {
    setIsActiveGame(config.isActive);
    onConfirmExitRef.current = config.onConfirmExit;
  }, []);

  const clearGuard = useCallback(() => {
    setIsActiveGame(false);
    onConfirmExitRef.current = undefined;
    historyPushedRef.current = false;
  }, []);

  // Browser native exit protection (refresh, tab close, window close, external URL)
  useEffect(() => {
    if (!isActiveGame) return;

    const handleBeforeUnload = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = '';
    };

    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => {
      window.removeEventListener('beforeunload', handleBeforeUnload);
    };
  }, [isActiveGame]);

  // Browser back-button interception while an active game is ongoing
  useEffect(() => {
    if (!isActiveGame) {
      historyPushedRef.current = false;
      return;
    }

    if (!historyPushedRef.current) {
      window.history.pushState({ chessArenaGuard: true }, '', window.location.href);
      historyPushedRef.current = true;
    }

    const handlePopState = () => {
      if (!isActiveGame) return;
      window.history.pushState({ chessArenaGuard: true }, '', window.location.href);
      setPendingDestination('/');
      setShowDialog(true);
    };

    window.addEventListener('popstate', handlePopState);
    return () => {
      window.removeEventListener('popstate', handlePopState);
    };
  }, [isActiveGame]);

  const safeNavigate = useCallback(
    (to: string) => {
      if (isActiveGame) {
        setPendingDestination(to);
        setShowDialog(true);
      } else {
        navigate(to);
      }
    },
    [isActiveGame, navigate]
  );

  const handleConfirmExit = () => {
    const dest = pendingDestination || '/';
    const callback = onConfirmExitRef.current;
    setShowDialog(false);
    setPendingDestination(null);
    clearGuard();
    if (callback) callback();
    navigate(dest);
  };

  const handleCancelExit = () => {
    setShowDialog(false);
    setPendingDestination(null);
  };

  return (
    <ExitGuardContext.Provider value={{ setGuard, clearGuard, safeNavigate, isActiveGame }}>
      {children}

      {/* Custom Exit Confirmation Dialog */}
      <AnimatePresence>
        {showDialog && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[90] flex items-center justify-center bg-slate-950/80 backdrop-blur-md p-4"
            onClick={handleCancelExit}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.92, y: 14 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 8 }}
              transition={{ duration: 0.22, ease: [0.32, 0.72, 0, 1] }}
              onClick={(e) => e.stopPropagation()}
              className="double-bezel-outer max-w-md w-full"
              role="dialog"
              aria-modal="true"
              aria-labelledby="exit-guard-title"
            >
              <div className="double-bezel-inner p-6 space-y-5">
                <div className="flex items-start gap-3.5">
                  <div className="w-11 h-11 rounded-2xl bg-amber-500/20 border border-amber-400/35 flex items-center justify-center text-amber-300 shrink-0">
                    <AlertTriangle className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 id="exit-guard-title" className="text-xl font-bold text-white">
                      Leaving the Game?
                    </h3>
                    <p className="text-sm text-slate-300 mt-1.5 leading-relaxed">
                      Are you sure you want to leave this ongoing match? Your game may be forfeited or interrupted.
                    </p>
                  </div>
                </div>

                <div className="flex flex-col sm:flex-row gap-2.5 pt-1">
                  <GlassButton
                    variant="danger"
                    className="flex-1"
                    onClick={handleConfirmExit}
                  >
                    YES, EXIT GAME
                  </GlassButton>
                  <GlassButton
                    variant="primary"
                    className="flex-1"
                    onClick={handleCancelExit}
                  >
                    NO, CONTINUE PLAYING
                  </GlassButton>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </ExitGuardContext.Provider>
  );
}

export function useExitGuard() {
  const ctx = useContext(ExitGuardContext);
  if (!ctx) throw new Error('useExitGuard must be used inside ExitGuardProvider');
  return ctx;
}

export function useGameExitGuard(isActive: boolean, onConfirmExit?: () => void) {
  const { setGuard, clearGuard } = useExitGuard();
  const callbackRef = useRef(onConfirmExit);
  callbackRef.current = onConfirmExit;

  useEffect(() => {
    if (isActive) {
      setGuard({
        isActive: true,
        onConfirmExit: () => callbackRef.current?.(),
      });
    } else {
      clearGuard();
    }
    return () => {
      clearGuard();
    };
  }, [isActive, setGuard, clearGuard]);
}

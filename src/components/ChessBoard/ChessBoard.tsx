import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Chess, type Square } from 'chess.js';
import { AnimatePresence, motion } from 'framer-motion';
import { ChessPieceSvg } from './ChessPieceSvg';
import { resolveBoardTheme } from '../../utils/chessHelpers';
import { useSettings } from '../../context/SettingsContext';
import type { PieceColor, PlayerSide } from '../../types/chess';

interface ChessBoardProps {
  fen: string;
  orientation?: PlayerSide;
  interactive?: boolean;
  allowedColor?: PieceColor | 'both';
  lastMove?: { from: string; to: string } | null;
  onMove: (from: string, to: string, promotion?: 'q' | 'r' | 'b' | 'n') => boolean | Promise<boolean>;
  maxWidthClass?: string;
}

const FILES = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'];
const RANKS = ['8', '7', '6', '5', '4', '3', '2', '1'];

export const ChessBoard: React.FC<ChessBoardProps> = ({
  fen,
  orientation = 'white',
  interactive = true,
  allowedColor = 'both',
  lastMove = null,
  onMove,
  maxWidthClass = 'max-w-[min(92vw,580px)]',
}) => {
  const { boardTheme, customColors, showCoordinates, showLegalMoves, animationsEnabled } =
    useSettings();
  const theme = resolveBoardTheme(boardTheme, customColors);

  const boardRef = useRef<HTMLDivElement | null>(null);
  const [selectedSquare, setSelectedSquare] = useState<Square | null>(null);
  const [pendingPromotion, setPendingPromotion] = useState<{
    from: Square;
    to: Square;
    color: PieceColor;
  } | null>(null);

  useEffect(() => {
    setSelectedSquare(null);
    setPendingPromotion(null);
  }, [fen]);

  // Pointer drag state
  const [dragState, setDragState] = useState<{
    from: Square;
    piece: { type: 'p' | 'n' | 'b' | 'r' | 'q' | 'k'; color: PieceColor };
    x: number;
    y: number;
    startX: number;
    startY: number;
    isDragging: boolean;
  } | null>(null);

  const chess = useMemo(() => {
    try {
      return new Chess(fen);
    } catch {
      return new Chess();
    }
  }, [fen]);

  const checkedKingSquare = useMemo(() => {
    if (!chess.inCheck()) return null;
    const turn = chess.turn();
    const board = chess.board();
    for (let r = 0; r < 8; r++) {
      for (let c = 0; c < 8; c++) {
        const sq = board[r][c];
        if (sq && sq.type === 'k' && sq.color === turn) {
          return `${FILES[c]}${8 - r}` as Square;
        }
      }
    }
    return null;
  }, [chess]);

  const legalTargets = useMemo(() => {
    if (!selectedSquare) return new Map<Square, { isCapture: boolean; isPromotion: boolean }>();
    const moves = chess.moves({ square: selectedSquare, verbose: true });
    const map = new Map<Square, { isCapture: boolean; isPromotion: boolean }>();
    for (const m of moves) {
      map.set(m.to, {
        isCapture: Boolean(m.captured || m.flags.includes('e')),
        isPromotion: Boolean(m.promotion),
      });
    }
    return map;
  }, [chess, selectedSquare]);

  const canInteractWithPiece = useCallback(
    (pieceColor: PieceColor) => {
      if (!interactive) return false;
      if (chess.isGameOver()) return false;
      if (chess.turn() !== pieceColor) return false;
      if (allowedColor !== 'both' && allowedColor !== pieceColor) return false;
      return true;
    },
    [interactive, chess, allowedColor]
  );

  const attemptMove = useCallback(
    (from: Square, to: Square) => {
      const moves = chess.moves({ square: from, verbose: true });
      const matching = moves.filter((m) => m.to === to);
      if (matching.length === 0) return false;

      if (matching.some((m) => m.promotion)) {
        setPendingPromotion({ from, to, color: chess.turn() });
        setSelectedSquare(null);
        return true;
      }

      setSelectedSquare(null);
      onMove(from, to);
      return true;
    },
    [chess, onMove]
  );

  const handleSquareClick = (square: Square) => {
    if (!interactive || pendingPromotion) return;

    if (selectedSquare === square) {
      setSelectedSquare(null);
      return;
    }

    if (selectedSquare && legalTargets.has(square)) {
      attemptMove(selectedSquare, square);
      return;
    }

    const piece = chess.get(square);
    if (piece && canInteractWithPiece(piece.color)) {
      setSelectedSquare(square);
    } else {
      setSelectedSquare(null);
    }
  };

  const getSquareFromPoint = (clientX: number, clientY: number): Square | null => {
    const el = boardRef.current;
    if (!el) return null;
    const rect = el.getBoundingClientRect();
    if (
      clientX < rect.left ||
      clientX > rect.right ||
      clientY < rect.top ||
      clientY > rect.bottom
    ) {
      return null;
    }
    const relX = (clientX - rect.left) / rect.width;
    const relY = (clientY - rect.top) / rect.height;
    const colIdx = Math.min(7, Math.max(0, Math.floor(relX * 8)));
    const rowIdx = Math.min(7, Math.max(0, Math.floor(relY * 8)));

    const file = orientation === 'white' ? FILES[colIdx] : FILES[7 - colIdx];
    const rank = orientation === 'white' ? RANKS[rowIdx] : RANKS[7 - rowIdx];
    return `${file}${rank}` as Square;
  };

  const handlePointerDown = (
    e: React.PointerEvent,
    square: Square,
    piece: { type: 'p' | 'n' | 'b' | 'r' | 'q' | 'k'; color: PieceColor } | null
  ) => {
    if (e.button !== 0 && e.pointerType === 'mouse') return;
    if (!interactive || pendingPromotion) return;

    // If clicking a legal target of already-selected piece, don't start drag
    if (selectedSquare && legalTargets.has(square)) {
      return;
    }

    if (!piece || !canInteractWithPiece(piece.color)) return;

    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    setDragState({
      from: square,
      piece,
      x: e.clientX,
      y: e.clientY,
      startX: e.clientX,
      startY: e.clientY,
      isDragging: false,
    });
  };

  const handlePointerMove = (e: React.PointerEvent) => {
    if (!dragState) return;
    const dist = Math.hypot(e.clientX - dragState.startX, e.clientY - dragState.startY);
    if (!dragState.isDragging && dist > 6) {
      setSelectedSquare(dragState.from);
      setDragState((prev) =>
        prev ? { ...prev, isDragging: true, x: e.clientX, y: e.clientY } : null
      );
    } else if (dragState.isDragging) {
      setDragState((prev) => (prev ? { ...prev, x: e.clientX, y: e.clientY } : null));
    }
  };

  const handlePointerUp = (e: React.PointerEvent) => {
    if (!dragState) return;
    const wasDragging = dragState.isDragging;
    const fromSquare = dragState.from;
    setDragState(null);

    if (wasDragging) {
      const targetSquare = getSquareFromPoint(e.clientX, e.clientY);
      if (targetSquare && targetSquare !== fromSquare) {
        const moves = chess.moves({ square: fromSquare, verbose: true });
        if (moves.some((m) => m.to === targetSquare)) {
          attemptMove(fromSquare, targetSquare);
          return;
        }
      }
    }
  };

  const displayRanks = orientation === 'white' ? RANKS : [...RANKS].reverse();
  const displayFiles = orientation === 'white' ? FILES : [...FILES].reverse();

  return (
    <div className={`relative w-full ${maxWidthClass} mx-auto select-none`}>
      <div
        className="double-bezel-outer transition-shadow duration-500"
        style={{ boxShadow: theme.ringGlow }}
      >
        <div className="relative overflow-hidden rounded-[18px] border border-white/15 bg-slate-950/80 p-1.5 sm:p-2">
          <div
            ref={boardRef}
            className="relative grid grid-cols-8 aspect-square w-full overflow-hidden rounded-xl border border-white/15 touch-none"
            role="grid"
            aria-label="Chessboard"
          >
            {displayRanks.map((rank, rowIdx) =>
              displayFiles.map((file, colIdx) => {
                const square = `${file}${rank}` as Square;
                const fileIndex = FILES.indexOf(file);
                const rankIndex = Number(rank);
                const isLight = (fileIndex + rankIndex) % 2 === 1;
                const piece = chess.get(square);

                const isSelected = selectedSquare === square;
                const isLastMove =
                  lastMove?.from === square || lastMove?.to === square;
                const isCheckedKing = checkedKingSquare === square;
                const legalInfo = showLegalMoves ? legalTargets.get(square) : undefined;
                const isBeingDragged =
                  dragState?.isDragging && dragState.from === square;

                const showRankLabel = showCoordinates && colIdx === 0;
                const showFileLabel = showCoordinates && rowIdx === 7;

                return (
                  <button
                    key={square}
                    type="button"
                    onClick={() => handleSquareClick(square)}
                    onPointerDown={(e) => handlePointerDown(e, square, piece || null)}
                    onPointerMove={handlePointerMove}
                    onPointerUp={handlePointerUp}
                    onPointerCancel={() => setDragState(null)}
                    aria-label={`Square ${square}${piece ? ` ${piece.color === 'w' ? 'white' : 'black'} ${piece.type}` : ''}`}
                    className="relative flex items-center justify-center aspect-square focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300 focus-visible:z-10"
                    style={{
                      backgroundColor: isLight ? theme.lightSquare : theme.darkSquare,
                    }}
                  >
                    {/* Last move tint */}
                    {isLastMove && (
                      <span
                        className="absolute inset-0 pointer-events-none"
                        style={{
                          backgroundColor: theme.lastMoveOverlay,
                          boxShadow:
                            lastMove?.to === square
                              ? 'inset 0 0 0 2px rgba(250, 204, 21, 0.75)'
                              : undefined,
                        }}
                      />
                    )}

                    {/* Selected square tint */}
                    {isSelected && (
                      <span
                        className="absolute inset-0 pointer-events-none"
                        style={{ backgroundColor: theme.selectedOverlay }}
                      />
                    )}

                    {/* King in check pulse */}
                    {isCheckedKing && (
                      <span
                        className="absolute inset-0 pointer-events-none animate-pulse"
                        style={{
                          background:
                            'radial-gradient(circle, rgba(244,63,94,0.85) 0%, rgba(225,29,72,0.45) 55%, rgba(225,29,72,0) 78%)',
                        }}
                      />
                    )}

                    {/* Rank label (1-8) */}
                    {showRankLabel && (
                      <span
                        className="absolute top-0.5 left-1 text-[10px] sm:text-[11px] font-bold leading-none pointer-events-none"
                        style={{ color: isLight ? theme.coordOnLight : theme.coordOnDark }}
                      >
                        {rank}
                      </span>
                    )}

                    {/* File label (A-H) */}
                    {showFileLabel && (
                      <span
                        className="absolute bottom-0.5 right-1 text-[10px] sm:text-[11px] font-bold leading-none uppercase pointer-events-none"
                        style={{ color: isLight ? theme.coordOnLight : theme.coordOnDark }}
                      >
                        {file}
                      </span>
                    )}

                    {/* Legal move indicator */}
                    {legalInfo && !legalInfo.isCapture && (
                      <span className="absolute w-[28%] h-[28%] rounded-full bg-slate-950/35 ring-2 ring-cyan-300/60 pointer-events-none z-10" />
                    )}
                    {legalInfo && legalInfo.isCapture && (
                      <span className="absolute inset-[6%] rounded-full border-[3px] sm:border-4 border-cyan-300/80 shadow-[0_0_12px_rgba(34,211,238,0.45)] pointer-events-none z-10" />
                    )}

                    {/* Piece */}
                    {piece && !isBeingDragged && (
                      <motion.div
                        key={`${square}-${piece.color}-${piece.type}`}
                        initial={animationsEnabled ? { scale: 0.9, opacity: 0.85 } : false}
                        animate={{ scale: isSelected ? 1.08 : 1, opacity: 1 }}
                        transition={
                          animationsEnabled
                            ? { type: 'spring', stiffness: 450, damping: 28 }
                            : { duration: 0 }
                        }
                        className={`w-[82%] h-[82%] z-20 ${
                          canInteractWithPiece(piece.color)
                            ? 'cursor-grab active:cursor-grabbing'
                            : 'cursor-default'
                        }`}
                      >
                        <ChessPieceSvg type={piece.type} color={piece.color} />
                      </motion.div>
                    )}
                  </button>
                );
              })
            )}

            {/* Promotion Overlay Modal */}
            <AnimatePresence>
              {pendingPromotion && (
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  className="absolute inset-0 z-40 bg-slate-950/75 backdrop-blur-md flex flex-col items-center justify-center p-4"
                >
                  <p className="text-sm font-semibold uppercase tracking-wider text-cyan-200 mb-3">
                    Choose Promotion Piece
                  </p>
                  <div className="grid grid-cols-4 gap-3 glass-panel p-3 rounded-2xl">
                    {(['q', 'r', 'b', 'n'] as const).map((promoType) => (
                      <button
                        key={promoType}
                        type="button"
                        onClick={() => {
                          const { from, to } = pendingPromotion;
                          setPendingPromotion(null);
                          onMove(from, to, promoType);
                        }}
                        className="w-14 h-14 sm:w-16 sm:h-16 rounded-xl bg-white/10 hover:bg-violet-500/30 border border-white/15 hover:border-cyan-300/60 p-2 transition-all hover:scale-105"
                        aria-label={`Promote to ${promoType}`}
                      >
                        <ChessPieceSvg type={promoType} color={pendingPromotion.color} />
                      </button>
                    ))}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>
      </div>

      {/* Floating dragged piece */}
      {dragState?.isDragging && (
        <div
          className="fixed pointer-events-none z-[80] w-14 h-14 sm:w-16 sm:h-16 -translate-x-1/2 -translate-y-1/2"
          style={{ left: dragState.x, top: dragState.y }}
        >
          <ChessPieceSvg type={dragState.piece.type} color={dragState.piece.color} />
        </div>
      )}
    </div>
  );
};

import type { Request, Response, NextFunction } from 'express';
import {
  completeGameRecord,
  createGameRecord,
  getGameDetailsById,
  getPlatformStats,
  saveMoveRecord,
} from '../models/gameModel.js';
import { updateUserStatsAfterMatch } from '../models/userModel.js';
import type { AuthenticatedRequest } from '../middleware/auth.js';
import { ApiError } from '../middleware/errorHandler.js';
import { AI_RATINGS } from '../utils/elo.js';
import { roomService } from '../services/roomService.js';

export async function recordComputerGame(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const {
      playerColor,
      difficulty,
      timeControl,
      winner,
      resultReason,
      totalMoves,
      durationSeconds,
      finalFen,
      pgn,
      moves,
    } = req.body as {
      playerColor: 'white' | 'black';
      difficulty: string;
      timeControl: string;
      winner: 'white' | 'black' | 'draw';
      resultReason: string;
      totalMoves: number;
      durationSeconds: number;
      finalFen: string;
      pgn: string;
      moves?: Array<{
        moveNumber: number;
        from: string;
        to: string;
        san: string;
        fen: string;
      }>;
    };

    if (!playerColor || !difficulty || !timeControl || !winner || !finalFen) {
      throw new ApiError(400, 'Missing required match completion fields');
    }

    const userId = req.user?.userId ?? null;
    const playerName = req.user?.username ?? 'Guest Player';
    const aiLabel = `Chess AI (${difficulty.charAt(0).toUpperCase() + difficulty.slice(1)})`;

    const gameId = await createGameRecord({
      whitePlayerId: playerColor === 'white' ? userId : null,
      blackPlayerId: playerColor === 'black' ? userId : null,
      whiteName: playerColor === 'white' ? playerName : aiLabel,
      blackName: playerColor === 'black' ? playerName : aiLabel,
      gameMode: 'computer',
      difficulty,
      timeControl,
      currentFen: finalFen,
      status: 'active',
    });

    if (Array.isArray(moves)) {
      for (const m of moves) {
        await saveMoveRecord({
          gameId,
          playerId: null,
          moveNumber: m.moveNumber,
          fromSquare: m.from,
          toSquare: m.to,
          san: m.san,
          fenAfterMove: m.fen,
          pgn: pgn || '',
        });
      }
    }

    await completeGameRecord({
      gameId,
      winner,
      resultReason: resultReason || 'completed',
      totalMoves: Number(totalMoves || 0),
      durationSeconds: Number(durationSeconds || 0),
      finalFen,
      pgn: pgn || '',
    });

    let ratingResult: { newRating: number; ratingDelta: number } | null = null;
    if (userId) {
      const outcome =
        winner === 'draw' ? 'draw' : winner === playerColor ? 'win' : 'loss';
      const aiRating = AI_RATINGS[difficulty.toLowerCase()] ?? 1200;
      ratingResult = await updateUserStatsAfterMatch({
        userId,
        outcome,
        opponentRating: aiRating,
      });
    }

    res.status(201).json({
      gameId,
      ratingUpdate: ratingResult,
    });
  } catch (err) {
    next(err);
  }
}

export async function getStats(_req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const activePlayers = roomService.getOnlineCount();
    const stats = await getPlatformStats(activePlayers);
    res.json(stats);
  } catch (err) {
    next(err);
  }
}

export async function checkRoom(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const code = String(req.params.roomCode || '').trim().toUpperCase();
    const validation = roomService.validateJoinable(code);
    if (!validation.valid) {
      res.status(404).json({ valid: false, error: validation.error });
      return;
    }
    res.json({ valid: true, room: validation.summary });
  } catch (err) {
    next(err);
  }
}

export async function getGameById(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    if (!req.user) {
      throw new ApiError(401, 'Authentication required to view match history');
    }

    const gameId = String(req.params.gameId || '').trim();
    const game = await getGameDetailsById(gameId);
    if (!game) {
      throw new ApiError(404, 'Game not found');
    }

    // Strict ownership check: only participants in this match can view its details & replay
    const isParticipant =
      game.whitePlayerId === req.user.userId || game.blackPlayerId === req.user.userId;
    if (!isParticipant) {
      throw new ApiError(403, 'You do not have permission to view another player\'s match details');
    }

    const { whitePlayerId: _w, blackPlayerId: _b, ...safeGame } = game;
    res.json({ game: safeGame });
  } catch (err) {
    next(err);
  }
}

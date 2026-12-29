import { Chess } from 'chess.js';
import { generateId, generateRoomCode } from '../utils/roomCode.js';
import {
  completeGameRecord,
  createGameRecord,
  deleteMovesAfter,
  saveChatMessageRecord,
  saveMoveRecord,
  updateGamePlayersAndStatus,
} from '../models/gameModel.js';
import { findUserById, updateUserStatsAfterMatch } from '../models/userModel.js';

export type TimeControlKey = '1+0' | '3+0' | '10+0' | '30+0' | 'unlimited';

export interface PlayerSeat {
  socketId: string | null;
  playerId: string | null;
  sessionToken: string;
  name: string;
  rating: number;
  profilePicture: string;
  connected: boolean;
  undosRemaining: number;
}

export interface RoomMove {
  moveNumber: number;
  from: string;
  to: string;
  san: string;
  fen: string;
  color: 'w' | 'b';
}

export interface RoomChatMessage {
  id: string;
  senderName: string;
  senderSide: 'white' | 'black';
  message: string;
  createdAt: string;
}

export interface GameRoom {
  gameId: string;
  roomCode: string;
  timeControl: TimeControlKey;
  initialTimeMs: number | null;
  whiteTimeMs: number | null;
  blackTimeMs: number | null;
  lastTurnStartedAt: number | null;
  chess: Chess;
  status: 'waiting' | 'active' | 'completed';
  white: PlayerSeat | null;
  black: PlayerSeat | null;
  drawOfferFrom: 'white' | 'black' | null;
  rematchRequestedBy: { white: boolean; black: boolean };
  moveHistory: RoomMove[];
  messages: RoomChatMessage[];
  createdAt: number;
  startedAt: number | null;
  winner: 'white' | 'black' | 'draw' | null;
  resultReason: string | null;
}

const TIME_CONTROL_MS: Record<TimeControlKey, number | null> = {
  '1+0': 60 * 1000,
  '3+0': 3 * 60 * 1000,
  '10+0': 10 * 60 * 1000,
  '30+0': 30 * 60 * 1000,
  unlimited: null,
};

export function parseTimeControl(raw: string): TimeControlKey {
  if (raw === '1+0' || raw === '3+0' || raw === '10+0' || raw === '30+0' || raw === 'unlimited') {
    return raw;
  }
  return '10+0';
}

class RoomService {
  private rooms = new Map<string, GameRoom>();
  private socketToRoom = new Map<string, string>();
  private onlineSockets = new Set<string>();

  registerSocket(socketId: string): void {
    this.onlineSockets.add(socketId);
  }

  unregisterSocket(socketId: string): void {
    this.onlineSockets.delete(socketId);
    this.socketToRoom.delete(socketId);
  }

  getOnlineCount(): number {
    return this.onlineSockets.size;
  }

  getRoomByCode(code: string): GameRoom | undefined {
    return this.rooms.get(code.toUpperCase());
  }

  getRoomBySocket(socketId: string): GameRoom | undefined {
    const code = this.socketToRoom.get(socketId);
    return code ? this.rooms.get(code) : undefined;
  }

  bindSocketToRoom(socketId: string, roomCode: string): void {
    this.socketToRoom.set(socketId, roomCode.toUpperCase());
  }

  async createRoom(params: {
    socketId: string;
    playerId: string | null;
    sessionToken?: string;
    name: string;
    rating: number;
    profilePicture: string;
    colorPreference: 'white' | 'black' | 'random';
    timeControl: TimeControlKey;
  }): Promise<{ room: GameRoom; assignedColor: 'white' | 'black'; sessionToken: string }> {
    let roomCode = generateRoomCode();
    while (this.rooms.has(roomCode)) {
      roomCode = generateRoomCode();
    }

    const assignedColor: 'white' | 'black' =
      params.colorPreference === 'random'
        ? Math.random() < 0.5
          ? 'white'
          : 'black'
        : params.colorPreference;

    const sessionToken = params.sessionToken || generateId();
    const initialTimeMs = TIME_CONTROL_MS[params.timeControl];
    const chess = new Chess();

    const seat: PlayerSeat = {
      socketId: params.socketId,
      playerId: params.playerId,
      sessionToken,
      name: params.name,
      rating: params.rating,
      profilePicture: params.profilePicture,
      connected: true,
      undosRemaining: 3,
    };

    const gameId = await createGameRecord({
      roomCode,
      whitePlayerId: assignedColor === 'white' ? params.playerId : null,
      blackPlayerId: assignedColor === 'black' ? params.playerId : null,
      whiteName: assignedColor === 'white' ? params.name : 'Waiting...',
      blackName: assignedColor === 'black' ? params.name : 'Waiting...',
      gameMode: 'friend',
      difficulty: null,
      timeControl: params.timeControl,
      currentFen: chess.fen(),
      status: 'waiting',
    });

    const room: GameRoom = {
      gameId,
      roomCode,
      timeControl: params.timeControl,
      initialTimeMs,
      whiteTimeMs: initialTimeMs,
      blackTimeMs: initialTimeMs,
      lastTurnStartedAt: null,
      chess,
      status: 'waiting',
      white: assignedColor === 'white' ? seat : null,
      black: assignedColor === 'black' ? seat : null,
      drawOfferFrom: null,
      rematchRequestedBy: { white: false, black: false },
      moveHistory: [],
      messages: [],
      createdAt: Date.now(),
      startedAt: null,
      winner: null,
      resultReason: null,
    };

    this.rooms.set(roomCode, room);
    this.bindSocketToRoom(params.socketId, roomCode);

    return { room, assignedColor, sessionToken };
  }

  validateJoinable(roomCode: string): {
    valid: boolean;
    error?: string;
    summary?: { roomCode: string; timeControl: TimeControlKey; status: string; hostName: string };
  } {
    const room = this.rooms.get(roomCode.toUpperCase());
    if (!room) {
      return { valid: false, error: 'Room not found. Please verify the 6-character code.' };
    }
    if (room.status === 'completed') {
      return { valid: false, error: 'This match has already ended.' };
    }
    if (room.white && room.black) {
      return { valid: false, error: 'This room is already full.' };
    }
    const hostName = room.white?.name || room.black?.name || 'Host';
    return {
      valid: true,
      summary: {
        roomCode: room.roomCode,
        timeControl: room.timeControl,
        status: room.status,
        hostName,
      },
    };
  }

  async joinRoom(params: {
    roomCode: string;
    socketId: string;
    playerId: string | null;
    sessionToken?: string;
    name: string;
    rating: number;
    profilePicture: string;
  }): Promise<{
    ok: boolean;
    error?: string;
    room?: GameRoom;
    assignedColor?: 'white' | 'black';
    sessionToken?: string;
    reconnected?: boolean;
  }> {
    const code = params.roomCode.trim().toUpperCase();
    const room = this.rooms.get(code);
    if (!room) {
      return { ok: false, error: 'Room not found. Check the room code and try again.' };
    }

    // Check if player is reconnecting to an existing seat via sessionToken or playerId
    if (
      room.white &&
      ((params.sessionToken && room.white.sessionToken === params.sessionToken) ||
        (params.playerId && room.white.playerId === params.playerId))
    ) {
      room.white.socketId = params.socketId;
      room.white.connected = true;
      this.bindSocketToRoom(params.socketId, code);
      return {
        ok: true,
        room,
        assignedColor: 'white',
        sessionToken: room.white.sessionToken,
        reconnected: true,
      };
    }

    if (
      room.black &&
      ((params.sessionToken && room.black.sessionToken === params.sessionToken) ||
        (params.playerId && room.black.playerId === params.playerId))
    ) {
      room.black.socketId = params.socketId;
      room.black.connected = true;
      this.bindSocketToRoom(params.socketId, code);
      return {
        ok: true,
        room,
        assignedColor: 'black',
        sessionToken: room.black.sessionToken,
        reconnected: true,
      };
    }

    if (room.status === 'completed') {
      return { ok: false, error: 'Cannot join an already completed game.' };
    }

    if (room.white && room.black) {
      return { ok: false, error: 'This room is already full.' };
    }

    const sessionToken = params.sessionToken || generateId();
    const seat: PlayerSeat = {
      socketId: params.socketId,
      playerId: params.playerId,
      sessionToken,
      name: params.name,
      rating: params.rating,
      profilePicture: params.profilePicture,
      connected: true,
      undosRemaining: 3,
    };

    const assignedColor: 'white' | 'black' = room.white ? 'black' : 'white';
    if (assignedColor === 'white') {
      room.white = seat;
    } else {
      room.black = seat;
    }

    room.status = 'active';
    room.startedAt = Date.now();
    room.lastTurnStartedAt = Date.now();

    await updateGamePlayersAndStatus({
      gameId: room.gameId,
      whitePlayerId: room.white?.playerId,
      blackPlayerId: room.black?.playerId,
      whiteName: room.white?.name || 'White',
      blackName: room.black?.name || 'Black',
      status: 'active',
    });

    this.bindSocketToRoom(params.socketId, code);

    return {
      ok: true,
      room,
      assignedColor,
      sessionToken,
      reconnected: false,
    };
  }

  getPlayerSide(room: GameRoom, socketId: string): 'white' | 'black' | null {
    if (room.white?.socketId === socketId) return 'white';
    if (room.black?.socketId === socketId) return 'black';
    return null;
  }

  async makeMove(params: {
    roomCode: string;
    socketId: string;
    from: string;
    to: string;
    promotion?: string;
  }): Promise<{
    ok: boolean;
    error?: string;
    room?: GameRoom;
    move?: RoomMove;
    gameOver?: boolean;
  }> {
    const room = this.rooms.get(params.roomCode.toUpperCase());
    if (!room) return { ok: false, error: 'Room not found' };
    if (room.status !== 'active') return { ok: false, error: 'Game is not active' };

    const side = this.getPlayerSide(room, params.socketId);
    if (!side) return { ok: false, error: 'You are not a player in this room' };

    const turnColor = room.chess.turn() === 'w' ? 'white' : 'black';
    if (side !== turnColor) {
      return { ok: false, error: 'It is not your turn' };
    }

    // Deduct elapsed clock for moving player
    const now = Date.now();
    if (room.initialTimeMs !== null && room.lastTurnStartedAt !== null) {
      const elapsed = now - room.lastTurnStartedAt;
      if (side === 'white' && room.whiteTimeMs !== null) {
        room.whiteTimeMs = Math.max(0, room.whiteTimeMs - elapsed);
        if (room.whiteTimeMs === 0) {
          await this.finalizeGame(room, 'black', 'timeout');
          return { ok: false, error: 'Time expired', room, gameOver: true };
        }
      } else if (side === 'black' && room.blackTimeMs !== null) {
        room.blackTimeMs = Math.max(0, room.blackTimeMs - elapsed);
        if (room.blackTimeMs === 0) {
          await this.finalizeGame(room, 'white', 'timeout');
          return { ok: false, error: 'Time expired', room, gameOver: true };
        }
      }
    }

    let chessMove;
    try {
      chessMove = room.chess.move({
        from: params.from,
        to: params.to,
        promotion: (params.promotion as 'q' | 'r' | 'b' | 'n' | undefined) || 'q',
      });
    } catch {
      return { ok: false, error: 'Illegal move' };
    }

    if (!chessMove) {
      return { ok: false, error: 'Illegal move' };
    }

    room.drawOfferFrom = null;
    room.lastTurnStartedAt = now;

    const moveRecord: RoomMove = {
      moveNumber: room.moveHistory.length + 1,
      from: chessMove.from,
      to: chessMove.to,
      san: chessMove.san,
      fen: room.chess.fen(),
      color: chessMove.color,
    };
    room.moveHistory.push(moveRecord);

    const playerSeat = side === 'white' ? room.white : room.black;
    await saveMoveRecord({
      gameId: room.gameId,
      playerId: playerSeat?.playerId ?? null,
      moveNumber: moveRecord.moveNumber,
      fromSquare: moveRecord.from,
      toSquare: moveRecord.to,
      san: moveRecord.san,
      fenAfterMove: moveRecord.fen,
      pgn: room.chess.pgn(),
    });

    // Evaluate game end conditions
    let gameOver = false;
    if (room.chess.isCheckmate()) {
      await this.finalizeGame(room, side, 'checkmate');
      gameOver = true;
    } else if (room.chess.isStalemate()) {
      await this.finalizeGame(room, 'draw', 'stalemate');
      gameOver = true;
    } else if (room.chess.isThreefoldRepetition()) {
      await this.finalizeGame(room, 'draw', 'threefold repetition');
      gameOver = true;
    } else if (room.chess.isInsufficientMaterial()) {
      await this.finalizeGame(room, 'draw', 'insufficient material');
      gameOver = true;
    } else if (room.chess.isDraw()) {
      await this.finalizeGame(room, 'draw', 'fifty-move rule');
      gameOver = true;
    }

    return { ok: true, room, move: moveRecord, gameOver };
  }

  async finalizeGame(
    room: GameRoom,
    winner: 'white' | 'black' | 'draw',
    resultReason: string
  ): Promise<void> {
    if (room.status === 'completed') return;
    room.status = 'completed';
    room.winner = winner;
    room.resultReason = resultReason;

    const durationSeconds = room.startedAt
      ? Math.max(1, Math.round((Date.now() - room.startedAt) / 1000))
      : 0;

    await completeGameRecord({
      gameId: room.gameId,
      winner,
      resultReason,
      totalMoves: room.moveHistory.length,
      durationSeconds,
      finalFen: room.chess.fen(),
      pgn: room.chess.pgn(),
    });

    // Update authenticated player ratings & statistics
    const whiteId = room.white?.playerId;
    const blackId = room.black?.playerId;

    const whiteDb = whiteId ? await findUserById(whiteId) : null;
    const blackDb = blackId ? await findUserById(blackId) : null;

    const whiteRating = whiteDb ? Number(whiteDb.rating) : room.white?.rating ?? 1200;
    const blackRating = blackDb ? Number(blackDb.rating) : room.black?.rating ?? 1200;

    if (whiteId) {
      const outcome = winner === 'draw' ? 'draw' : winner === 'white' ? 'win' : 'loss';
      const updated = await updateUserStatsAfterMatch({
        userId: whiteId,
        outcome,
        opponentRating: blackRating,
      });
      if (room.white) room.white.rating = updated.newRating;
    }

    if (blackId) {
      const outcome = winner === 'draw' ? 'draw' : winner === 'black' ? 'win' : 'loss';
      const updated = await updateUserStatsAfterMatch({
        userId: blackId,
        outcome,
        opponentRating: whiteRating,
      });
      if (room.black) room.black.rating = updated.newRating;
    }
  }

  async addChatMessage(params: {
    room: GameRoom;
    socketId: string;
    message: string;
  }): Promise<RoomChatMessage | null> {
    const side = this.getPlayerSide(params.room, params.socketId);
    if (!side) return null;

    const clean = params.message.trim().slice(0, 300);
    if (!clean) return null;

    const seat = side === 'white' ? params.room.white : params.room.black;
    if (!seat) return null;

    const saved = await saveChatMessageRecord({
      gameId: params.room.gameId,
      senderId: seat.playerId,
      senderName: seat.name,
      message: clean,
    });

    const msg: RoomChatMessage = {
      id: saved.id,
      senderName: seat.name,
      senderSide: side,
      message: clean,
      createdAt: saved.createdAt,
    };

    params.room.messages.push(msg);
    if (params.room.messages.length > 100) {
      params.room.messages = params.room.messages.slice(-100);
    }

    return msg;
  }

  async undoMove(params: {
    roomCode: string;
    socketId: string;
  }): Promise<{
    ok: boolean;
    error?: string;
    room?: GameRoom;
    side?: 'white' | 'black';
    undosRemaining?: number;
    pliesUndone?: number;
  }> {
    const room = this.rooms.get(params.roomCode.toUpperCase());
    if (!room) return { ok: false, error: 'Room not found' };
    if (room.status !== 'active') return { ok: false, error: 'Game is not active' };

    const side = this.getPlayerSide(room, params.socketId);
    if (!side) return { ok: false, error: 'You are not a player in this room' };

    const seat = side === 'white' ? room.white : room.black;
    if (!seat) return { ok: false, error: 'Player seat not found' };

    if (seat.undosRemaining <= 0) {
      return { ok: false, error: 'No undos left for this match (limit: 3 per player).' };
    }

    if (room.moveHistory.length === 0) {
      return { ok: false, error: 'No moves to undo yet.' };
    }

    const turnSide: 'white' | 'black' = room.chess.turn() === 'w' ? 'white' : 'black';
    let pliesToUndo = 0;

    if (turnSide !== side) {
      // Opponent hasn't replied yet: undo requester's single last move
      pliesToUndo = 1;
    } else if (room.moveHistory.length >= 2) {
      // Opponent already replied: undo opponent's reply + requester's move
      pliesToUndo = 2;
    } else {
      return { ok: false, error: 'You have not made a move to undo yet.' };
    }

    let actuallyUndone = 0;
    for (let i = 0; i < pliesToUndo; i++) {
      const popped = room.chess.undo();
      if (!popped) break;
      room.moveHistory.pop();
      actuallyUndone += 1;
    }

    if (actuallyUndone === 0) {
      return { ok: false, error: 'Could not undo move.' };
    }

    seat.undosRemaining -= 1;
    room.drawOfferFrom = null;
    room.lastTurnStartedAt = Date.now();

    await deleteMovesAfter({
      gameId: room.gameId,
      remainingMoveCount: room.moveHistory.length,
      currentFen: room.chess.fen(),
      pgn: room.chess.pgn(),
    });

    return {
      ok: true,
      room,
      side,
      undosRemaining: seat.undosRemaining,
      pliesUndone: actuallyUndone,
    };
  }

  async startRematch(room: GameRoom): Promise<GameRoom> {
    // Swap white and black seats for fair rematch and reset undos to 3 each
    const prevWhite = room.white;
    const prevBlack = room.black;
    if (prevWhite) prevWhite.undosRemaining = 3;
    if (prevBlack) prevBlack.undosRemaining = 3;
    room.white = prevBlack;
    room.black = prevWhite;
    room.chess = new Chess();
    room.status = 'active';
    room.winner = null;
    room.resultReason = null;
    room.drawOfferFrom = null;
    room.rematchRequestedBy = { white: false, black: false };
    room.moveHistory = [];
    room.whiteTimeMs = room.initialTimeMs;
    room.blackTimeMs = room.initialTimeMs;
    room.startedAt = Date.now();
    room.lastTurnStartedAt = Date.now();

    room.gameId = await createGameRecord({
      roomCode: room.roomCode,
      whitePlayerId: room.white?.playerId ?? null,
      blackPlayerId: room.black?.playerId ?? null,
      whiteName: room.white?.name || 'White',
      blackName: room.black?.name || 'Black',
      gameMode: 'friend',
      difficulty: null,
      timeControl: room.timeControl,
      currentFen: room.chess.fen(),
      status: 'active',
    });

    return room;
  }

  getLiveClocks(room: GameRoom): { whiteTimeMs: number | null; blackTimeMs: number | null } {
    if (room.initialTimeMs === null || room.status !== 'active' || room.lastTurnStartedAt === null) {
      return { whiteTimeMs: room.whiteTimeMs, blackTimeMs: room.blackTimeMs };
    }
    const elapsed = Date.now() - room.lastTurnStartedAt;
    const turn = room.chess.turn();
    return {
      whiteTimeMs:
        turn === 'w' && room.whiteTimeMs !== null
          ? Math.max(0, room.whiteTimeMs - elapsed)
          : room.whiteTimeMs,
      blackTimeMs:
        turn === 'b' && room.blackTimeMs !== null
          ? Math.max(0, room.blackTimeMs - elapsed)
          : room.blackTimeMs,
    };
  }

  serializeRoom(room: GameRoom) {
    const clocks = this.getLiveClocks(room);
    return {
      gameId: room.gameId,
      roomCode: room.roomCode,
      timeControl: room.timeControl,
      status: room.status,
      fen: room.chess.fen(),
      pgn: room.chess.pgn(),
      turn: room.chess.turn() === 'w' ? 'white' : 'black',
      inCheck: room.chess.inCheck(),
      whiteTimeMs: clocks.whiteTimeMs,
      blackTimeMs: clocks.blackTimeMs,
      white: room.white
        ? {
            name: room.white.name,
            rating: room.white.rating,
            profilePicture: room.white.profilePicture,
            connected: room.white.connected,
            undosRemaining: room.white.undosRemaining,
          }
        : null,
      black: room.black
        ? {
            name: room.black.name,
            rating: room.black.rating,
            profilePicture: room.black.profilePicture,
            connected: room.black.connected,
            undosRemaining: room.black.undosRemaining,
          }
        : null,
      moveHistory: room.moveHistory,
      messages: room.messages,
      drawOfferFrom: room.drawOfferFrom,
      rematchRequestedBy: room.rematchRequestedBy,
      winner: room.winner,
      resultReason: room.resultReason,
      startedAt: room.startedAt,
    };
  }

  async checkTimeouts(onTimeout: (room: GameRoom) => void): Promise<void> {
    for (const room of this.rooms.values()) {
      if (room.status !== 'active' || room.initialTimeMs === null) continue;
      const clocks = this.getLiveClocks(room);
      if (clocks.whiteTimeMs !== null && clocks.whiteTimeMs <= 0) {
        room.whiteTimeMs = 0;
        await this.finalizeGame(room, 'black', 'timeout');
        onTimeout(room);
      } else if (clocks.blackTimeMs !== null && clocks.blackTimeMs <= 0) {
        room.blackTimeMs = 0;
        await this.finalizeGame(room, 'white', 'timeout');
        onTimeout(room);
      }
    }
  }

  markDisconnected(socketId: string): { room: GameRoom; side: 'white' | 'black' } | null {
    const room = this.getRoomBySocket(socketId);
    if (!room) return null;

    if (room.white?.socketId === socketId) {
      room.white.connected = false;
      return { room, side: 'white' };
    }
    if (room.black?.socketId === socketId) {
      room.black.connected = false;
      return { room, side: 'black' };
    }
    return null;
  }
}

export const roomService = new RoomService();

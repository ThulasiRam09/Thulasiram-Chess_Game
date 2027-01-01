import type { Server, Socket } from 'socket.io';
import { verifyToken } from '../middleware/auth.js';
import { findUserById } from '../models/userModel.js';
import { parseTimeControl, roomService } from '../services/roomService.js';

interface SocketIdentity {
  playerId: string | null;
  name: string;
  rating: number;
  profilePicture: string;
}

async function resolveSocketIdentity(
  socket: Socket,
  fallbackName?: string,
  fallbackToken?: string
): Promise<SocketIdentity> {
  const token = (socket.handshake.auth?.token as string | undefined) || fallbackToken;
  if (token) {
    const payload = verifyToken(token);
    if (payload) {
      const user = await findUserById(payload.userId);
      if (user) {
        return {
          playerId: user.id,
          name: user.username,
          rating: Number(user.rating),
          profilePicture: user.profile_picture || 'knight-violet',
        };
      }
    }
  }

  const cleanGuest = (fallbackName || '').trim().slice(0, 20);
  return {
    playerId: null,
    name: cleanGuest || `Guest_${socket.id.slice(0, 4).toUpperCase()}`,
    rating: 1200,
    profilePicture: 'knight-cyan',
  };
}

export function registerChessSockets(io: Server): void {
  // Periodic timeout & clock sync check
  setInterval(async () => {
    await roomService.checkTimeouts((room) => {
      io.to(room.roomCode).emit('game:state', roomService.serializeRoom(room));
      io.to(room.roomCode).emit('game:over', {
        winner: room.winner,
        reason: room.resultReason,
        state: roomService.serializeRoom(room),
      });
    });
  }, 1000);

  io.on('connection', (socket: Socket) => {
    roomService.registerSocket(socket.id);

    socket.on(
      'room:create',
      async (
        payload: {
          colorPreference?: 'white' | 'black' | 'random';
          timeControl?: string;
          playerName?: string;
          sessionToken?: string;
          authToken?: string;
        },
        ack?: (res: unknown) => void
      ) => {
        try {
          const identity = await resolveSocketIdentity(
            socket,
            payload?.playerName,
            payload?.authToken
          );
          if (!identity.playerId) {
            ack?.({
              ok: false,
              error: 'Please sign in to play with friends.',
              authRequired: true,
            });
            return;
          }
          const colorPreference =
            payload?.colorPreference === 'white' ||
            payload?.colorPreference === 'black' ||
            payload?.colorPreference === 'random'
              ? payload.colorPreference
              : 'random';
          const timeControl = parseTimeControl(payload?.timeControl || '10+0');

          const { room, assignedColor, sessionToken } = await roomService.createRoom({
            socketId: socket.id,
            playerId: identity.playerId,
            sessionToken: payload?.sessionToken,
            name: identity.name,
            rating: identity.rating,
            profilePicture: identity.profilePicture,
            colorPreference,
            timeControl,
          });

          await socket.join(room.roomCode);

          const response = {
            ok: true,
            roomCode: room.roomCode,
            assignedColor,
            sessionToken,
            state: roomService.serializeRoom(room),
          };
          ack?.(response);
          socket.emit('room:joined', response);
        } catch (err) {
          console.error('[Socket room:create]', err);
          ack?.({ ok: false, error: 'Failed to create room' });
        }
      }
    );

    socket.on(
      'room:join',
      async (
        payload: {
          roomCode: string;
          playerName?: string;
          sessionToken?: string;
          authToken?: string;
        },
        ack?: (res: unknown) => void
      ) => {
        try {
          if (!payload?.roomCode) {
            ack?.({ ok: false, error: 'Room code is required' });
            return;
          }

          const identity = await resolveSocketIdentity(
            socket,
            payload?.playerName,
            payload?.authToken
          );
          if (!identity.playerId) {
            ack?.({
              ok: false,
              error: 'Please sign in to play with friends.',
              authRequired: true,
            });
            return;
          }
          const result = await roomService.joinRoom({
            roomCode: payload.roomCode,
            socketId: socket.id,
            playerId: identity.playerId,
            sessionToken: payload?.sessionToken,
            name: identity.name,
            rating: identity.rating,
            profilePicture: identity.profilePicture,
          });

          if (!result.ok || !result.room) {
            ack?.({ ok: false, error: result.error || 'Could not join room' });
            return;
          }

          const room = result.room;
          await socket.join(room.roomCode);

          const serialized = roomService.serializeRoom(room);
          const response = {
            ok: true,
            roomCode: room.roomCode,
            assignedColor: result.assignedColor,
            sessionToken: result.sessionToken,
            reconnected: result.reconnected,
            state: serialized,
          };

          ack?.(response);
          socket.emit('room:joined', response);

          if (result.reconnected) {
            socket.to(room.roomCode).emit('player:connection', {
              side: result.assignedColor,
              connected: true,
              state: serialized,
            });
          } else if (room.status === 'active') {
            io.to(room.roomCode).emit('game:started', serialized);
          }
        } catch (err) {
          console.error('[Socket room:join]', err);
          ack?.({ ok: false, error: 'Failed to join room' });
        }
      }
    );

    socket.on(
      'game:move',
      async (
        payload: { roomCode: string; from: string; to: string; promotion?: string },
        ack?: (res: unknown) => void
      ) => {
        try {
          if (!payload?.roomCode || !payload?.from || !payload?.to) {
            ack?.({ ok: false, error: 'Invalid move payload' });
            return;
          }

          const result = await roomService.makeMove({
            roomCode: payload.roomCode,
            socketId: socket.id,
            from: payload.from,
            to: payload.to,
            promotion: payload.promotion,
          });

          if (!result.ok || !result.room) {
            ack?.({ ok: false, error: result.error || 'Illegal move' });
            if (result.gameOver && result.room) {
              const serialized = roomService.serializeRoom(result.room);
              io.to(result.room.roomCode).emit('game:state', serialized);
              io.to(result.room.roomCode).emit('game:over', {
                winner: result.room.winner,
                reason: result.room.resultReason,
                state: serialized,
              });
            }
            return;
          }

          const serialized = roomService.serializeRoom(result.room);
          io.to(result.room.roomCode).emit('game:state', serialized);
          ack?.({ ok: true, move: result.move, state: serialized });

          if (result.gameOver) {
            io.to(result.room.roomCode).emit('game:over', {
              winner: result.room.winner,
              reason: result.room.resultReason,
              state: serialized,
            });
          }
        } catch (err) {
          console.error('[Socket game:move]', err);
          ack?.({ ok: false, error: 'Failed to process move' });
        }
      }
    );

    socket.on(
      'game:undo',
      async (payload: { roomCode: string }, ack?: (res: unknown) => void) => {
        try {
          const result = await roomService.undoMove({
            roomCode: payload?.roomCode || '',
            socketId: socket.id,
          });

          if (!result.ok || !result.room) {
            ack?.({ ok: false, error: result.error || 'Could not undo move' });
            return;
          }

          const serialized = roomService.serializeRoom(result.room);
          io.to(result.room.roomCode).emit('game:state', serialized);
          socket.to(result.room.roomCode).emit('game:undone', {
            side: result.side,
            undosRemaining: result.undosRemaining,
          });
          ack?.({
            ok: true,
            undosRemaining: result.undosRemaining,
            pliesUndone: result.pliesUndone,
            state: serialized,
          });
        } catch (err) {
          console.error('[Socket game:undo]', err);
          ack?.({ ok: false, error: 'Failed to undo move' });
        }
      }
    );

    socket.on('game:resign', async (payload: { roomCode: string }) => {
      const room = roomService.getRoomByCode(payload?.roomCode || '');
      if (!room || room.status !== 'active') return;
      const side = roomService.getPlayerSide(room, socket.id);
      if (!side) return;

      const winner = side === 'white' ? 'black' : 'white';
      await roomService.finalizeGame(room, winner, 'resignation');
      const serialized = roomService.serializeRoom(room);
      io.to(room.roomCode).emit('game:state', serialized);
      io.to(room.roomCode).emit('game:over', {
        winner,
        reason: 'resignation',
        state: serialized,
      });
    });

    socket.on('game:draw_offer', (payload: { roomCode: string }) => {
      const room = roomService.getRoomByCode(payload?.roomCode || '');
      if (!room || room.status !== 'active') return;
      const side = roomService.getPlayerSide(room, socket.id);
      if (!side) return;

      room.drawOfferFrom = side;
      io.to(room.roomCode).emit('game:state', roomService.serializeRoom(room));
      socket.to(room.roomCode).emit('game:draw_offered', { from: side });
    });

    socket.on('game:draw_respond', async (payload: { roomCode: string; accept: boolean }) => {
      const room = roomService.getRoomByCode(payload?.roomCode || '');
      if (!room || room.status !== 'active' || !room.drawOfferFrom) return;
      const side = roomService.getPlayerSide(room, socket.id);
      if (!side || side === room.drawOfferFrom) return;

      if (payload.accept) {
        room.drawOfferFrom = null;
        await roomService.finalizeGame(room, 'draw', 'agreement');
        const serialized = roomService.serializeRoom(room);
        io.to(room.roomCode).emit('game:state', serialized);
        io.to(room.roomCode).emit('game:over', {
          winner: 'draw',
          reason: 'agreement',
          state: serialized,
        });
      } else {
        room.drawOfferFrom = null;
        io.to(room.roomCode).emit('game:state', roomService.serializeRoom(room));
        socket.to(room.roomCode).emit('game:draw_declined');
      }
    });

    socket.on('game:rematch_request', async (payload: { roomCode: string }) => {
      const room = roomService.getRoomByCode(payload?.roomCode || '');
      if (!room || room.status !== 'completed') return;
      const side = roomService.getPlayerSide(room, socket.id);
      if (!side) return;

      room.rematchRequestedBy[side] = true;

      if (room.rematchRequestedBy.white && room.rematchRequestedBy.black) {
        await roomService.startRematch(room);
        const serialized = roomService.serializeRoom(room);
        // Inform each player of their new swapped color
        if (room.white?.socketId) {
          io.to(room.white.socketId).emit('game:rematch_started', {
            assignedColor: 'white',
            state: serialized,
          });
        }
        if (room.black?.socketId) {
          io.to(room.black.socketId).emit('game:rematch_started', {
            assignedColor: 'black',
            state: serialized,
          });
        }
      } else {
        io.to(room.roomCode).emit('game:state', roomService.serializeRoom(room));
        socket.to(room.roomCode).emit('game:rematch_offered', { from: side });
      }
    });

    socket.on(
      'chat:send',
      async (
        payload: { roomCode: string; message: string },
        ack?: (res: unknown) => void
      ) => {
        const room = roomService.getRoomByCode(payload?.roomCode || '');
        if (!room) {
          ack?.({ ok: false, error: 'Room not found' });
          return;
        }
        const msg = await roomService.addChatMessage({
          room,
          socketId: socket.id,
          message: payload?.message || '',
        });
        if (!msg) {
          ack?.({ ok: false, error: 'Message could not be sent' });
          return;
        }
        io.to(room.roomCode).emit('chat:message', msg);
        ack?.({ ok: true, message: msg });
      }
    );

    socket.on(
      'chat:reaction',
      (payload: { roomCode: string; reaction: string }) => {
        const room = roomService.getRoomByCode(payload?.roomCode || '');
        if (!room) return;
        const side = roomService.getPlayerSide(room, socket.id);
        if (!side) return;
        const allowed = ['👍', '😊', '🤔', '😮', 'GG'];
        const clean = String(payload?.reaction || '').trim();
        if (!allowed.includes(clean)) return;

        io.to(room.roomCode).emit('chat:reaction', {
          side,
          reaction: clean,
          timestamp: Date.now(),
        });
      }
    );

    socket.on('disconnect', () => {
      const disc = roomService.markDisconnected(socket.id);
      roomService.unregisterSocket(socket.id);
      if (disc) {
        io.to(disc.room.roomCode).emit('player:connection', {
          side: disc.side,
          connected: false,
          state: roomService.serializeRoom(disc.room),
        });
      }
    });
  });
}

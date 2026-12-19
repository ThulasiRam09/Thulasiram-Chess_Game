import { io, type Socket } from 'socket.io-client';

const SOCKET_URL = import.meta.env.VITE_SOCKET_URL || undefined;

let socketInstance: Socket | null = null;

export function getSocket(): Socket {
  const token = localStorage.getItem('chess_arena_token');
  if (!socketInstance) {
    socketInstance = io(SOCKET_URL, {
      autoConnect: true,
      transports: ['websocket', 'polling'],
      auth: token ? { token } : {},
    });
  }
  return socketInstance;
}

export function refreshSocketAuth(): void {
  const token = localStorage.getItem('chess_arena_token');
  if (socketInstance) {
    socketInstance.auth = token ? { token } : {};
    if (socketInstance.connected) {
      socketInstance.disconnect().connect();
    }
  }
}

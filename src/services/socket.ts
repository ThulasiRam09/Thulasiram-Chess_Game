import { io, type Socket } from 'socket.io-client';

const SOCKET_URL = import.meta.env.VITE_SOCKET_URL || undefined;

let socketInstance: Socket | null = null;

export function getSocket(): Socket {
  if (!socketInstance) {
    socketInstance = io(SOCKET_URL, {
      autoConnect: true,
      transports: ['websocket', 'polling'],
      auth: (cb) => {
        const token = localStorage.getItem('chess_arena_token');
        cb(token ? { token } : {});
      },
    });
  }
  return socketInstance;
}

export function refreshSocketAuth(): void {
  if (socketInstance && (socketInstance.connected || socketInstance.active)) {
    socketInstance.disconnect().connect();
  }
}

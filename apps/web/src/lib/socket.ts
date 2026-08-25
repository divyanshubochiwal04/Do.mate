import { io, Socket } from 'socket.io-client';

let socket: Socket | null = null;

export function getSocket(): Socket {
  if (!socket && typeof window !== 'undefined') {
    const token = localStorage.getItem('domate_access_token');
    socket = io('http://localhost:4000', {
      auth: { token },
      autoConnect: false,
    });
  }
  return socket!;
}

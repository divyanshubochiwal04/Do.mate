import { io, Socket } from 'socket.io-client';

let socket: Socket | null = null;

const getSocketUrl = (): string => {
  if (process.env.NEXT_PUBLIC_SOCKET_URL) {
    return process.env.NEXT_PUBLIC_SOCKET_URL;
  }
  if (process.env.NEXT_PUBLIC_API_URL) {
    return process.env.NEXT_PUBLIC_API_URL.replace(/\/api\/v1\/?$/, '');
  }
  if (typeof window !== 'undefined' && window.location.origin) {
    return window.location.origin;
  }
  return 'http://localhost:4000';
};

export function getSocket(): Socket {
  if (!socket && typeof window !== 'undefined') {
    const token = localStorage.getItem('domate_access_token');
    socket = io(getSocketUrl(), {
      auth: { token },
      autoConnect: false,
    });
  }
  return socket!;
}

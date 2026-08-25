import { create } from 'zustand';
import { UserPublicProfile, AuthTokens } from '@domate/types';
import { api } from '../lib/api';

interface AuthState {
  user: UserPublicProfile | null;
  tokens: AuthTokens | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  setAuth: (user: UserPublicProfile, tokens: AuthTokens) => void;
  updateUser: (user: UserPublicProfile) => void;
  logout: () => Promise<void>;
  checkAuth: () => Promise<void>;
}

export const useAuthStore = create<AuthState>((set) => ({
  user: null,
  tokens: null,
  isAuthenticated: false,
  isLoading: true,

  setAuth: (user, tokens) => {
    if (typeof window !== 'undefined') {
      localStorage.setItem('domate_access_token', tokens.accessToken);
      localStorage.setItem('domate_refresh_token', tokens.refreshToken);
      localStorage.setItem('domate_user', JSON.stringify(user));
    }
    set({ user, tokens, isAuthenticated: true, isLoading: false });
  },

  updateUser: (user) => {
    if (typeof window !== 'undefined') {
      localStorage.setItem('domate_user', JSON.stringify(user));
    }
    set({ user });
  },

  logout: async () => {
    try {
      await api.post('/auth/logout');
    } catch {}
    if (typeof window !== 'undefined') {
      localStorage.removeItem('domate_access_token');
      localStorage.removeItem('domate_refresh_token');
      localStorage.removeItem('domate_user');
    }
    set({ user: null, tokens: null, isAuthenticated: false, isLoading: false });
  },

  checkAuth: async () => {
    if (typeof window === 'undefined') return;
    const token = localStorage.getItem('domate_access_token');
    const userStr = localStorage.getItem('domate_user');

    if (token && userStr) {
      try {
        const user = JSON.parse(userStr);
        set({ user, isAuthenticated: true, isLoading: false });
      } catch {
        set({ user: null, isAuthenticated: false, isLoading: false });
      }
    } else {
      set({ user: null, isAuthenticated: false, isLoading: false });
    }
  },
}));

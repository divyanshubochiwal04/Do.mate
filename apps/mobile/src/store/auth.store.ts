import { create } from 'zustand';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { getApiBaseUrl } from '../services/api';

export interface AuthUser {
  id: string;
  name: string;
  email: string;
  role: string;
}

interface AuthState {
  user: AuthUser | null;
  accessToken: string | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  login: (email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
  checkAuth: () => Promise<void>;
}

export const useAuthStore = create<AuthState>((set) => ({
  user: null,
  accessToken: null,
  isAuthenticated: false,
  isLoading: true,

  login: async (email: string, password: string) => {
    const res = await fetch(`${getApiBaseUrl()}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password }),
    });

    const json = await res.json().catch(() => ({}));
    if (!res.ok) {
      const msg = Array.isArray(json.message)
        ? json.message.join(', ')
        : json.message || 'Login failed';
      throw new Error(msg);
    }

    const token =
      json.data?.tokens?.accessToken ||
      json.tokens?.accessToken ||
      json.data?.accessToken ||
      json.accessToken;

    const user =
      json.data?.user || json.user;

    if (!token) throw new Error('No token received from server');

    await AsyncStorage.setItem('domate_access_token', token);
    if (json.data?.tokens?.refreshToken || json.tokens?.refreshToken) {
      await AsyncStorage.setItem(
        'domate_refresh_token',
        json.data?.tokens?.refreshToken || json.tokens?.refreshToken,
      );
    }
    if (user) {
      await AsyncStorage.setItem('domate_user', JSON.stringify(user));
    }

    set({ user, accessToken: token, isAuthenticated: true, isLoading: false });
  },

  logout: async () => {
    await AsyncStorage.multiRemove([
      'domate_access_token',
      'domate_refresh_token',
      'domate_user',
    ]);
    set({ user: null, accessToken: null, isAuthenticated: false, isLoading: false });
  },

  checkAuth: async () => {
    try {
      const token = await AsyncStorage.getItem('domate_access_token');
      const userStr = await AsyncStorage.getItem('domate_user');
      if (token && userStr) {
        const user = JSON.parse(userStr);
        set({ user, accessToken: token, isAuthenticated: true, isLoading: false });
      } else {
        set({ isLoading: false });
      }
    } catch {
      set({ isLoading: false });
    }
  },
}));

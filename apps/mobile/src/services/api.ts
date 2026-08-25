import AsyncStorage from '@react-native-async-storage/async-storage';
import { ApiResponse, ApiErrorResponse } from '@domate/contracts';
import { Platform } from 'react-native';

declare const process: { env: Record<string, string | undefined> };

const DEFAULT_LAN_IP = '10.22.157.159';

export const getApiBaseUrl = (): string => {
  if (process.env.EXPO_PUBLIC_API_URL) {
    return process.env.EXPO_PUBLIC_API_URL;
  }
  if (Platform.OS === 'web' && typeof window !== 'undefined') {
    return `http://${window.location.hostname}:4000/api/v1`;
  }
  return `http://${DEFAULT_LAN_IP}:4000/api/v1`;
};

class MobileApiClient {
  private async getAuthToken(): Promise<string | null> {
    return AsyncStorage.getItem('domate_access_token');
  }

  private async getHeaders(): Promise<Record<string, string>> {
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
    };
    const token = await this.getAuthToken();
    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }
    return headers;
  }

  private async fetchWithTimeout(
    url: string,
    options: RequestInit = {},
    timeoutMs = 10000,
  ): Promise<Response> {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), timeoutMs);
    try {
      const res = await fetch(url, { ...options, signal: controller.signal });
      clearTimeout(timeoutId);
      return res;
    } catch (err: any) {
      clearTimeout(timeoutId);
      if (err.name === 'AbortError') {
        throw new Error(`Connection to backend (${DEFAULT_LAN_IP}:4000) timed out.`);
      }
      throw err;
    }
  }

  async get<T>(
    path: string,
    query?: Record<string, string | number | boolean | undefined>,
  ): Promise<T> {
    let url = `${getApiBaseUrl()}${path}`;
    if (query) {
      const filteredQuery = Object.entries(query)
        .filter(([_, v]) => v !== undefined && v !== '')
        .map(([k, v]) => `${encodeURIComponent(k)}=${encodeURIComponent(String(v))}`)
        .join('&');
      if (filteredQuery) url += `?${filteredQuery}`;
    }
    const headers = await this.getHeaders();
    const res = await this.fetchWithTimeout(url, { method: 'GET', headers });
    return this.handleResponse<T>(res);
  }

  async post<T>(path: string, body?: unknown): Promise<T> {
    const headers = await this.getHeaders();
    const res = await this.fetchWithTimeout(`${getApiBaseUrl()}${path}`, {
      method: 'POST',
      headers,
      body: body ? JSON.stringify(body) : undefined,
    });
    return this.handleResponse<T>(res);
  }

  async patch<T>(path: string, body?: unknown): Promise<T> {
    const headers = await this.getHeaders();
    const res = await this.fetchWithTimeout(`${getApiBaseUrl()}${path}`, {
      method: 'PATCH',
      headers,
      body: body ? JSON.stringify(body) : undefined,
    });
    return this.handleResponse<T>(res);
  }

  async delete<T>(path: string): Promise<T> {
    const headers = await this.getHeaders();
    delete headers['Content-Type'];
    const res = await this.fetchWithTimeout(`${getApiBaseUrl()}${path}`, {
      method: 'DELETE',
      headers,
    });
    return this.handleResponse<T>(res);
  }

  private async handleResponse<T>(res: Response): Promise<T> {
    if (res.status === 401) {
      // Clear stale token so next render shows LoginScreen
      await AsyncStorage.removeItem('domate_access_token');
      throw new Error('Session expired. Please sign in again.');
    }
    const json = await res.json().catch(() => ({}));
    if (!res.ok) {
      const errorObj = json as ApiErrorResponse;
      const message = Array.isArray(errorObj.message)
        ? errorObj.message.join(', ')
        : errorObj.message || res.statusText || 'An error occurred';
      throw new Error(message);
    }
    const apiRes = json as ApiResponse<T>;
    return (apiRes.data !== undefined ? apiRes.data : json) as T;
  }
}

export const mobileApi = new MobileApiClient();

import { ApiResponse, ApiErrorResponse } from '@domate/contracts';

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000/api/v1';

class ApiClient {
  private getHeaders(): HeadersInit {
    const headers: HeadersInit = {
      'Content-Type': 'application/json',
    };

    if (typeof window !== 'undefined') {
      const token = localStorage.getItem('domate_access_token');
      if (token) {
        headers['Authorization'] = `Bearer ${token}`;
      }
    }

    return headers;
  }

  async get<T>(path: string, query?: Record<string, string | number | boolean | undefined>): Promise<T> {
    let url = `${API_BASE_URL}${path}`;
    if (query) {
      const filteredQuery = Object.entries(query)
        .filter(([_, v]) => v !== undefined && v !== '')
        .map(([k, v]) => `${encodeURIComponent(k)}=${encodeURIComponent(String(v))}`)
        .join('&');
      if (filteredQuery) {
        url += `?${filteredQuery}`;
      }
    }

    const res = await fetch(url, {
      method: 'GET',
      headers: this.getHeaders(),
    });

    return this.handleResponse<T>(res);
  }

  async post<T>(path: string, body?: unknown): Promise<T> {
    const res = await fetch(`${API_BASE_URL}${path}`, {
      method: 'POST',
      headers: this.getHeaders(),
      body: body ? JSON.stringify(body) : undefined,
    });

    return this.handleResponse<T>(res);
  }

  async patch<T>(path: string, body?: unknown): Promise<T> {
    const res = await fetch(`${API_BASE_URL}${path}`, {
      method: 'PATCH',
      headers: this.getHeaders(),
      body: body ? JSON.stringify(body) : undefined,
    });

    return this.handleResponse<T>(res);
  }

  async delete<T>(path: string): Promise<T> {
    const headers = { ...(this.getHeaders() as Record<string, string>) };
    delete headers['Content-Type'];
    const res = await fetch(`${API_BASE_URL}${path}`, {
      method: 'DELETE',
      headers,
    });

    return this.handleResponse<T>(res);
  }

  private async handleResponse<T>(res: Response): Promise<T> {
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

export const api = new ApiClient();

/**
 * Thin fetch wrapper for the auth API. The session token lives in an httpOnly cookie set by the
 * server, so the frontend never sees or stores it.
 */
export interface User {
  id: number;
  username: string;
  email: string;
}

export class ApiError extends Error {
  constructor(message: string, public readonly status: number) {
    super(message);
  }
}

async function request<T>(path: string, method: 'GET' | 'POST', body?: unknown): Promise<T> {
  let res: Response;
  try {
    res = await fetch(`/api${path}`, {
      method,
      credentials: 'same-origin',
      headers: body !== undefined ? { 'Content-Type': 'application/json' } : undefined,
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
  } catch {
    throw new ApiError('Cannot reach the server. Check your connection and try again.', 0);
  }

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const raw = (data as { message?: string | string[] }).message;
    const message = Array.isArray(raw) ? raw.join('. ') : raw || 'Request failed';
    throw new ApiError(message, res.status);
  }
  return data as T;
}

export const authApi = {
  signup: (username: string, email: string, password: string) =>
    request<{ message: string }>('/auth/signup', 'POST', { username, email, password }),

  login: (email: string, password: string) =>
    request<{ user: User }>('/auth/login', 'POST', { email, password }),

  logout: () => request<{ message: string }>('/auth/logout', 'POST'),

  me: () => request<{ user: User }>('/auth/me', 'GET'),

  forgotPassword: (email: string) =>
    request<{ message: string }>('/auth/forgot-password', 'POST', { email }),

  resetPassword: (email: string, code: string, newPassword: string) =>
    request<{ message: string }>('/auth/reset-password', 'POST', { email, code, newPassword }),

  changePassword: (currentPassword: string, newPassword: string) =>
    request<{ message: string; user: User }>('/auth/change-password', 'POST', { currentPassword, newPassword }),
};

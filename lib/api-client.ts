import { currentMarket } from './market';

/** Gọi API nội bộ từ giao diện. */
export class ApiError extends Error {
  constructor(public status: number, message: string) { super(message); }
}

export async function api<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`/api${path}`, { ...init, headers: { 'Content-Type': 'application/json', 'x-market': currentMarket(), ...init?.headers } });
  const body = await res.json().catch(() => ({}));
  if (!res.ok) {
    // Phiên hết hạn giữa chừng: về trang đăng nhập.
    if (res.status === 401 && !path.startsWith('/auth/')) window.location.assign('/login');
    throw new ApiError(res.status, body.error || `Lỗi ${res.status}`);
  }
  return body.data as T;
}

export const send = <T>(method: 'POST' | 'PATCH' | 'DELETE', path: string, body: unknown = {}) => api<T>(path, { method, body: JSON.stringify(body) });

export const errorText = (e: unknown) => (e instanceof Error ? e.message : 'Lỗi không xác định');

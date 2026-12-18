import 'server-only';
import bcrypt from 'bcryptjs';
import { jwtVerify, SignJWT } from 'jose';
import { cookies } from 'next/headers';
import type { SessionUser } from '@/types/auth';
import { config } from './config';
import { getSupabase, TABLES } from './supabase';

export const SESSION_COOKIE = 'crm_session';
const SESSION_HOURS = 12;

function secretKey() {
  if (config.jwtSecret.length < 32) throw new Error('JWT_SECRET cần ít nhất 32 ký tự.');
  return new TextEncoder().encode(config.jwtSecret);
}

// Dấu vân tay mật khẩu: đổi mật khẩu thì phiên cũ hết hiệu lực.
const fingerprint = (hash: string) => hash.slice(-12);

export async function login(email: string, password: string): Promise<SessionUser | null> {
  const { data, error } = await getSupabase('vn').from(TABLES.users).select('id,email,name,role,password_hash,active').eq('email', email.toLowerCase()).maybeSingle();
  if (error) throw new Error(error.message);
  // Luôn so sánh bcrypt để thời gian phản hồi không lộ email nào tồn tại.
  const hash = data?.password_hash || '$2a$10$CwTycUXWue0Thq9StjUM0uJ8yXj0aK8CqKp1cP9nYy3uXx0F0mXyG';
  const match = await bcrypt.compare(password, hash);
  if (!data || !data.active || !match) return null;

  const token = await new SignJWT({ pv: fingerprint(data.password_hash) })
    .setProtectedHeader({ alg: 'HS256' })
    .setSubject(data.id)
    .setExpirationTime(`${SESSION_HOURS}h`)
    .sign(secretKey());
  (await cookies()).set(SESSION_COOKIE, token, { httpOnly: true, sameSite: 'lax', secure: process.env.NODE_ENV === 'production', path: '/', maxAge: SESSION_HOURS * 3600 });
  return { id: data.id, email: data.email, name: data.name, role: data.role };
}

export async function clearSession() {
  (await cookies()).delete(SESSION_COOKIE);
}

/** Đọc lại bảng users mỗi lần để khoá tài khoản / đổi quyền có hiệu lực ngay. */
export async function getSessionUser(): Promise<SessionUser | null> {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  if (!token) return null;
  let sub: string, pv: unknown;
  try {
    const { payload } = await jwtVerify(token, secretKey(), { algorithms: ['HS256'] });
    sub = String(payload.sub);
    pv = payload.pv;
  } catch {
    return null;
  }
  const { data } = await getSupabase('vn').from(TABLES.users).select('id,email,name,role,password_hash,active').eq('id', sub).maybeSingle();
  if (!data || !data.active || fingerprint(data.password_hash) !== pv) return null;
  return { id: data.id, email: data.email, name: data.name, role: data.role };
}

import { fail, ok, publicRoute, readBody } from '@/lib/server/api';
import { login } from '@/lib/server/auth';
import { loginSchema } from '@/lib/server/validation';

// Chống dò mật khẩu (trong bộ nhớ của một tiến trình): 5 lần sai / 15 phút cho mỗi email.
const failures = new Map<string, { count: number; until: number }>();

export const POST = publicRoute(async (req) => {
  const { email, password } = await readBody(req, loginSchema);
  const key = email.toLowerCase();
  const now = Date.now();
  const entry = failures.get(key);
  if (entry && entry.until > now && entry.count >= 5) return fail('Sai quá nhiều lần, thử lại sau 15 phút.', 429);

  const user = await login(email, password);
  if (!user) {
    failures.set(key, { count: entry && entry.until > now ? entry.count + 1 : 1, until: now + 15 * 60_000 });
    return fail('Email hoặc mật khẩu không đúng.', 401);
  }
  failures.delete(key);
  return ok(user);
});

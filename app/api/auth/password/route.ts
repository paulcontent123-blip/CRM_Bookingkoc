import bcrypt from 'bcryptjs';
import { z } from 'zod';
import { HttpError, ok, readBody, route } from '@/lib/server/api';
import { login } from '@/lib/server/auth';
import { getSupabase, TABLES } from '@/lib/server/supabase';

export const POST = route(async ({ req, user }) => {
  const { current, next } = await readBody(req, z.object({ current: z.string().min(1).max(200), next: z.string().min(8).max(200) }));
  const table = () => getSupabase('vn').from(TABLES.users);
  const { data, error } = await table().select('password_hash').eq('id', user.id).single();
  if (error) throw new Error(error.message);
  if (!(await bcrypt.compare(current, data.password_hash))) throw new HttpError(400, 'Mật khẩu hiện tại không đúng.');
  const { error: e2 } = await table().update({ password_hash: await bcrypt.hash(next, 10) }).eq('id', user.id);
  if (e2) throw new Error(e2.message);
  await login(user.email, next); // phiên cũ hết hiệu lực, cấp phiên mới
  return ok(true);
});

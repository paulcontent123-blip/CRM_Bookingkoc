import 'server-only';
import bcrypt from 'bcryptjs';
import { HttpError } from '../api';
import { getSupabase, TABLES } from '../supabase';

const table = () => getSupabase('vn').from(TABLES.users);
const COLS = 'id,email,name,role,active,created_at';
const check = (error: { message: string } | null) => { if (error) throw new Error(error.message); };

export async function listUsers() {
  const { data, error } = await table().select(COLS).order('created_at');
  check(error);
  return data!;
}

export async function createUser(v: { email: string; name: string; role: string; password: string }) {
  const { data, error } = await table().insert({ email: v.email, name: v.name, role: v.role, password_hash: await bcrypt.hash(v.password, 10), active: true }).select(COLS).single();
  if (error?.code === '23505') throw new HttpError(409, 'Email này đã có tài khoản.');
  check(error);
  return data!;
}

export async function updateUser(id: string, selfId: string, v: { name?: string; role?: string; active?: boolean; password?: string }) {
  const { password, ...rest } = v;
  const patch: Record<string, unknown> = { ...rest };
  if (password) patch.password_hash = await bcrypt.hash(password, 10);
  if (!Object.keys(patch).length) throw new HttpError(400, 'Không có gì để cập nhật.');
  if (id === selfId && (v.active === false || (v.role && v.role !== 'admin'))) throw new HttpError(400, 'Không thể tự khóa hoặc hạ quyền tài khoản của chính mình.');
  const { data, error } = await table().update(patch).eq('id', id).select(COLS).maybeSingle();
  check(error);
  if (!data) throw new HttpError(404, 'Không tìm thấy tài khoản.');
  return data;
}

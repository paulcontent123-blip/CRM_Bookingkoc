import 'server-only';
import { z } from 'zod';
import type { PressField, PressOutlet, PressValues } from '@/lib/press';
import { HttpError } from '../api';
import { getSupabase } from '../supabase';

const check = (error: { message: string; code?: string } | null) => {
  if (error?.code === '42P01' || error?.code === 'PGRST205') throw new HttpError(503, 'Database chưa có bảng báo chí. Chạy "npm run db:migrate" rồi thử lại.');
  if (error?.code === '23503') throw new HttpError(404, 'Không tìm thấy tờ báo.');
  if (error) throw new Error(error.message);
};

/** Ô trống thành null; link thiếu "https://" được thêm vào, chỉ nhận http(s). */
export function pressSchema(fields: PressField[]) {
  const one = (f: PressField) => {
    if (f.type === 'money') return z.number().int().nonnegative().max(1e13).nullable();
    const text = z.string().trim().max(2000);
    if (f.required) return text.min(1).max(300);
    const value = f.type === 'url'
      ? text.transform((v) => (v && !/^[a-z][a-z0-9+.-]*:/i.test(v) ? `https://${v}` : v)).refine((v) => !v || /^https?:\/\//i.test(v))
      : text;
    return value.nullable().transform((v) => v || null);
  };
  return z.object(Object.fromEntries(fields.map((f) => [f.key, f.required ? one(f) : one(f).optional()])));
}

export async function listPress() {
  const { data, error } = await getSupabase().from('press_outlets').select('*,rates:press_rates(*)').order('name').limit(1000);
  check(error);
  const rows = data as unknown as PressOutlet[];
  for (const o of rows) o.rates.sort((a, b) => String(a.category ?? '').localeCompare(String(b.category ?? ''), 'vi') || a.position.localeCompare(b.position, 'vi'));
  return rows;
}

export async function create(table: 'press_outlets' | 'press_rates', values: PressValues) {
  const { data, error } = await getSupabase().from(table).insert(values).select('id').single();
  check(error);
  return data!;
}

export async function update(table: 'press_outlets' | 'press_rates', id: string, values: PressValues) {
  const { data, error } = await getSupabase().from(table).update(values).eq('id', id).select('id');
  check(error);
  if (!data?.length) throw new HttpError(404, 'Không tìm thấy.');
}

export async function remove(table: 'press_outlets' | 'press_rates', id: string) {
  const { data, error } = await getSupabase().from(table).delete().eq('id', id).select('id');
  check(error);
  if (!data?.length) throw new HttpError(404, 'Không tìm thấy.');
}

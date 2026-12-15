import 'server-only';
import { KOC_PER_PAGE } from '@/lib/constants';
import { HttpError } from '../api';
import { getSupabase } from '../supabase';

const table = () => getSupabase().from('models');
const check = (error: { message: string } | null) => { if (error) throw new Error(error.message); };

export async function listModels(f: { search: string; status: string; currency: string; page: number }) {
  let q = table().select('*', { count: 'exact' });
  const s = f.search.replace(/[,()"\\{}*%_]/g, ' ').trim().slice(0, 100);
  if (s) q = q.or(['name', 'niche', 'location', 'channel_url', 'phone'].map((c) => `${c}.ilike."%${s}%"`).join(','));
  if (f.status) q = q.eq('status', f.status);
  if (f.currency) q = q.eq('currency', f.currency);
  const page = Math.max(1, Math.floor(f.page));
  const { data, error, count } = await q.order('created_at', { ascending: false }).order('id').range((page - 1) * KOC_PER_PAGE, page * KOC_PER_PAGE - 1);
  if (error && error.code !== 'PGRST103') throw new Error(error.message);
  return { rows: data || [], total: count || 0 };
}

export async function getModel(id: string) {
  const { data, error } = await table().select('*').eq('id', id).maybeSingle();
  check(error);
  if (!data) throw new HttpError(404, 'Không tìm thấy model.');
  return data;
}

function checkRate(m: Record<string, unknown>) {
  if (m.rate_min && m.rate_max && Number(m.rate_min) > Number(m.rate_max)) throw new HttpError(400, `"Giá từ" đang lớn hơn "Giá đến"${m.name ? ` (${m.name})` : ''}.`);
}

export async function createModels(rows: Record<string, unknown>[]) {
  rows.forEach(checkRate);
  const { data, error } = await table().insert(rows).select('id');
  check(error);
  return data!;
}

export async function updateModel(id: string, patch: Record<string, unknown>) {
  checkRate(patch);
  const { data, error } = await table().update(patch).eq('id', id).select('id');
  check(error);
  if (!data?.length) throw new HttpError(404, 'Không tìm thấy model.');
}

export async function deleteModel(id: string) {
  const { data, error } = await table().delete().eq('id', id).select('id');
  check(error);
  if (!data?.length) throw new HttpError(404, 'Không tìm thấy model.');
}

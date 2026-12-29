import 'server-only';
import { KOC_PER_PAGE } from '@/lib/constants';
import { HttpError } from '../api';
import { getSupabase, TABLES } from '../supabase';

const COLS = 'id,name,koc_type,platform_link,platform_type,followers,phone,email,quote_status,quote_note,owner_id';

/** KOC chưa có giá: không có số tiền, không có hình thức phí, không phải Freecast, không bị chặn. */
export async function listQuotes(f: { status: string; search: string; page: number }) {
  let q = getSupabase().from(TABLES.koc).select(COLS, { count: 'exact' })
    .is('fee_type', null).is('cast_tt', null).is('cast_hd', null).neq('koc_type', 'freecast').neq('status', 'blacklisted');
  if (f.status === 'todo') q = q.is('quote_status', null);
  else if (f.status) q = q.eq('quote_status', f.status);
  const s = f.search.replace(/[,()"\\{}*%_]/g, ' ').trim().slice(0, 100);
  if (s) q = q.or(['name', 'platform_link', 'phone'].map((c) => `${c}.ilike."%${s}%"`).join(','));
  const page = Math.max(1, Math.floor(f.page));
  const { data, error, count } = await q.order('followers', { ascending: false, nullsFirst: false }).order('id').range((page - 1) * KOC_PER_PAGE, page * KOC_PER_PAGE - 1);
  if (error && error.code !== 'PGRST103') throw new Error(error.message);
  return { rows: data || [], total: count || 0, page };
}

export async function saveQuote(id: string, patch: Record<string, unknown>) {
  if (patch.cast_tt) {
    // Form Sửa KOC lấy giá theo kênh, nên ghi cả vào kênh đầu.
    const { data, error } = await getSupabase().from(TABLES.koc).select('channels').eq('id', id).maybeSingle();
    if (error) throw new Error(error.message);
    if (data?.channels?.length) patch = { ...patch, channels: data.channels.map((c: object, i: number) => (i ? c : { ...c, cast_tt: patch.cast_tt })) };
  }
  const { data, error } = await getSupabase().from(TABLES.koc).update(patch).eq('id', id).select('id');
  if (error) throw new Error(error.message);
  if (!data?.length) throw new HttpError(404, 'Không tìm thấy KOC.');
}

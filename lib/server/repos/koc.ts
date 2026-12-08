import 'server-only';
import { KOC_PER_PAGE, SPECIAL_TYPES } from '@/lib/constants';
import type { Koc, KocStats } from '@/lib/types';
import { HttpError } from '../api';
import { getSupabase, TABLES } from '../supabase';

// Danh sách không trả thông tin thanh toán.
const LIST_COLUMNS = 'id,name,koc_type,status,channels,platform_link,platform_type,followers,cast_tt,category,region,tinh_thanh,total_campaigns';

const table = () => getSupabase().from(TABLES.koc);
const check = (error: { message: string } | null) => { if (error) throw new Error(error.message); };
/** Bỏ ký tự có nghĩa trong cú pháp lọc của PostgREST. */
const clean = (s: string) => s.replace(/[,()"\\{}*%_]/g, ' ').trim().slice(0, 100);

export interface KocQuery { search?: string; platform?: string; status?: string; type?: string; category?: string; page?: number }

export async function listKoc(f: KocQuery): Promise<{ rows: Koc[]; total: number; page: number }> {
  const build = () => filtered(f, LIST_COLUMNS);
  const run = async (page: number) => build().range((page - 1) * KOC_PER_PAGE, page * KOC_PER_PAGE - 1);

  let page = Math.max(1, Math.floor(f.page || 1));
  let res = await run(page);
  if (res.status === 416) res = await run((page = 1));
  check(res.error);
  return { rows: (res.data || []) as unknown as Koc[], total: res.count || 0, page };
}

function filtered(f: KocQuery, columns: string) {
    let q = table().select(columns, { count: 'exact' });
    const search = clean(f.search || '');
    if (search) q = q.or(['name', 'platform_link', 'region', 'phone'].map((c) => `${c}.ilike."%${search}%"`).join(','));
    if (f.platform) q = q.contains('platforms', [f.platform]);
    if (f.status) q = q.eq('status', f.status);
    const category = clean(f.category || '');
    if (category) q = q.or(`category.eq."${category}",tags.cs.{"${category}"}`);
    if (f.type === 'influencer') q = q.not('koc_type', 'in', `(${SPECIAL_TYPES.join(',')})`);
    else if (f.type === 'Model Shooting') q = q.contains('tags', ['Model Shooting']);
    else if (f.type) q = q.eq('koc_type', f.type);
    return q.order('name').order('id');
}

/** Toàn bộ KOC theo bộ lọc, dùng để xuất file (không gồm thông tin thanh toán). */
export async function exportKoc(f: KocQuery): Promise<Koc[]> {
  const rows: Koc[] = [];
  for (let from = 0; ; from += 1000) {
    const { data, error } = await filtered(f, LIST_COLUMNS + ',phone,email,cast_hd').range(from, from + 999);
    check(error);
    rows.push(...((data || []) as unknown as Koc[]));
    if ((data?.length || 0) < 1000) return rows;
  }
}

export async function getKoc(id: string): Promise<Koc> {
  const { data, error } = await table().select('*').eq('id', id).maybeSingle();
  check(error);
  if (!data) throw new HttpError(404, 'Không tìm thấy KOC.');
  return data as Koc;
}

export async function createKoc(values: Record<string, unknown>): Promise<Koc> {
  const { data, error } = await table().insert(values).select('*').single();
  check(error);
  return data as Koc;
}

export async function updateKoc(id: string, patch: Record<string, unknown>): Promise<Koc> {
  const { data, error } = await table().update(patch).eq('id', id).select('*').maybeSingle();
  check(error);
  if (!data) throw new HttpError(404, 'Không tìm thấy KOC.');
  return data as Koc;
}

/** Tên campaign lấy từ dữ liệu gốc, ghép thêm trạng thái nếu trùng campaign đang có. */
export async function kocCampaigns(id: string) {
  const koc = await getKoc(id);
  // Gộp tên không phân biệt hoa thường.
  const names = [...new Map([...(koc.campaign_names || []), ...(koc.campaign_name ? [koc.campaign_name] : [])].map((n) => [n.toUpperCase(), n])).values()];
  const { data, error } = await getSupabase().from(TABLES.campaigns).select('name,brand_name,status');
  check(error);
  return {
    name: koc.name,
    items: names.map((name) => {
      const n = name.toUpperCase();
      return { name, camp: (data || []).find((c) => c.name?.toUpperCase() === n || c.brand_name?.toUpperCase() === n) || null };
    }),
  };
}

export async function kocStats(): Promise<KocStats> {
  const { data, error } = await getSupabase().rpc('crm_stats');
  check(error);
  return data as KocStats;
}

export async function reconcileCampaignCounts(apply: boolean, userId: string, only?: string) {
  const { data, error } = await getSupabase().rpc('reconcile_campaign_counts', { p_apply: apply, p_user: userId, p_only: only ?? null });
  check(error);
  return data as { applied: boolean; changed: number; up: number; down: number; rows: { id: string; name: string; old: number; new: number }[] };
}

export async function deleteKoc(id: string) {
  const { data, error } = await getSupabase().from(TABLES.koc).delete().eq('id', id).select('id');
  if (error) throw new Error(error.message);
  if (!data?.length) throw new HttpError(404, 'Không tìm thấy KOC.');
}

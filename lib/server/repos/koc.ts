import 'server-only';
import { KOC_PER_PAGE, SPECIAL_TYPES } from '@/lib/constants';
import { feeFilters } from '@/lib/fee';
import type { Koc, KocStats } from '@/lib/types';
import { HttpError } from '../api';
import { getSupabase, TABLES } from '../supabase';
import { removeKocFiles } from './identity-files';

// Danh sách không trả thông tin thanh toán.
const LIST_COLUMNS = 'id,name,koc_type,status,channels,platform_link,platform_type,followers,cast_tt,cast_hd,fee_type,fee_max,fee_note,category,region,tinh_thanh,total_campaigns';

const table = () => getSupabase().from(TABLES.koc);
const check = (error: { message: string } | null) => { if (error) throw new Error(error.message); };
/** Bỏ ký tự có nghĩa trong cú pháp lọc của PostgREST. */
const clean = (s: string) => s.replace(/[,()"\\{}*%_]/g, ' ').trim().slice(0, 100);

export interface KocQuery { search?: string; platform?: string; status?: string; type?: string; category?: string; fee?: string; kind?: string; worked?: string; missing?: string; page?: number }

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
    const fee = feeFilters().find((x) => x.value === f.fee);
    if (fee?.range) {
      const [lo, hi] = fee.range;
      // Khoảng giá được tính nếu có phần giao với mức đang lọc.
      q = q.or(`and(fee_type.is.null,cast_tt.gte.${lo},cast_tt.lt.${hi}),and(fee_type.is.null,cast_tt.is.null,cast_hd.gte.${lo},cast_hd.lt.${hi}),and(fee_type.eq.range,cast_tt.lt.${hi},fee_max.gte.${lo})`);
    } else if (fee?.value === 'affiliate') q = q.or('fee_type.eq.affiliate,and(koc_type.eq.freecast,fee_type.is.null)');
    else if (fee?.value === 'none') q = q.is('fee_type', null).is('cast_tt', null).is('cast_hd', null).neq('koc_type', 'freecast');
    else if (fee) q = q.eq('fee_type', fee.value);
    if (f.kind === 'group' || f.kind === 'page') q = q.eq('channel_type', f.kind);
    if (f.worked) q = q.gt('total_campaigns', 0);
    if (f.missing === 'followers') q = q.or('followers.is.null,followers.eq.0');
    else if (f.missing === 'price') q = q.is('fee_type', null).is('cast_tt', null).is('cast_hd', null).neq('koc_type', 'freecast');
    else if (f.missing === 'phone' || f.missing === 'email' || f.missing === 'bank_info') q = q.or(`${f.missing}.is.null,${f.missing}.eq.""`);
    // KOC đủ thông tin lên trước; cùng mức thì KOC thêm sau hiển thị trước.
    return q.order('data_score', { ascending: false }).order('created_at', { ascending: false }).order('id');
}

/** Toàn bộ KOC theo bộ lọc, dùng để xuất file (không gồm thông tin thanh toán). */
export async function exportKoc(f: KocQuery): Promise<Koc[]> {
  const rows: Koc[] = [];
  for (let from = 0; ; from += 1000) {
    const { data, error } = await filtered(f, LIST_COLUMNS + ',phone,email').range(from, from + 999);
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
  const links = await getSupabase().from(TABLES.campaignKoc).select('videos,rounds,campaign:campaign_id(name)').eq('koc_id', id);
  check(links.error);
  const done = new Map((links.data as unknown as { videos: number; rounds: number; campaign: { name: string } | null }[]).map((l) => [l.campaign?.name.toUpperCase(), l]));
  return {
    name: koc.name,
    items: names.map((name) => {
      const n = name.toUpperCase();
      const link = done.get(n);
      return { name, videos: link?.videos ?? null, rounds: link?.rounds ?? null, camp: (data || []).find((c) => c.name?.toUpperCase() === n || c.brand_name?.toUpperCase() === n) || null };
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
  await removeKocFiles(id);
  const { data, error } = await getSupabase().from(TABLES.koc).delete().eq('id', id).select('id');
  if (error) throw new Error(error.message);
  if (!data?.length) throw new HttpError(404, 'Không tìm thấy KOC.');
}

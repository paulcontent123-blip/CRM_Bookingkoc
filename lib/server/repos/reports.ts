import 'server-only';
import { debtOf } from '@/lib/tracking';
import { HttpError } from '../api';
import { getSupabase, TABLES } from '../supabase';

const db = () => getSupabase();
const check = (error: { message: string; code?: string } | null) => {
  if (error?.code === '23503') throw new HttpError(404, 'Campaign không còn tồn tại.');
  if (error) throw new Error(error.message);
};

interface Expense { label: string; amount: number }

export async function getFinance(campaignId: string) {
  const { data, error } = await db().from('campaign_finance').select('revenue,expenses').eq('campaign_id', campaignId).maybeSingle();
  check(error);
  return { revenue: (data?.revenue ?? null) as number | null, expenses: (data?.expenses ?? []) as Expense[] };
}

export async function saveFinance(campaignId: string, v: { revenue: number | null; expenses: Expense[] }) {
  check((await db().from('campaign_finance').upsert({ campaign_id: campaignId, ...v })).error);
}

async function all<T>(query: (from: number, to: number) => PromiseLike<{ data: unknown; error: { message: string } | null }>): Promise<T[]> {
  const rows: T[] = [];
  for (let from = 0; ; from += 1000) {
    const { data, error } = await query(from, from + 999);
    check(error);
    rows.push(...(data as T[]));
    if ((data as T[]).length < 1000) return rows;
  }
}

interface Camp { id: string; name: string; brand_name: string | null; status: string; start_date: string | null; created_at: string }
interface Link { campaign_id: string; koc_id: string; cast_amount: number | null; advance: number | null; paid: number | null; views: number | null; video_url: string | null; koc: { name: string } | null }
interface Fin { campaign_id: string; revenue: number | null; expenses: Expense[] }

export async function report(f: { from: string; to: string; brand: string }) {
  const [camps, links, fins] = await Promise.all([
    all<Camp>((a, b) => db().from(TABLES.campaigns).select('id,name,brand_name,status,start_date,created_at').order('id').range(a, b)),
    all<Link>((a, b) => db().from(TABLES.campaignKoc).select('campaign_id,koc_id,cast_amount,advance,paid,views,video_url,koc:koc_id(name)').order('id').range(a, b)),
    all<Fin>((a, b) => db().from('campaign_finance').select('campaign_id,revenue,expenses').order('campaign_id').range(a, b)),
  ]);
  const dateOf = (c: Camp) => c.start_date || c.created_at.slice(0, 10);
  const picked = camps.filter((c) => (!f.from || dateOf(c) >= f.from) && (!f.to || dateOf(c) <= f.to) && (!f.brand || c.brand_name === f.brand));
  const byCampaign = new Map<string, Link[]>();
  for (const l of links) byCampaign.set(l.campaign_id, [...(byCampaign.get(l.campaign_id) || []), l]);
  const finance = new Map(fins.map((x) => [x.campaign_id, x]));
  const kocs = new Map<string, { id: string; name: string; campaigns: number; videos: number; views: number; cast: number; measured: number; measuredCast: number }>();

  const rows = picked.map((c) => {
    const ls = byCampaign.get(c.id) || [];
    const sum = (fn: (l: Link) => number) => ls.reduce((s, l) => s + fn(l), 0);
    for (const l of ls) {
      const k = kocs.get(l.koc_id) || { id: l.koc_id, name: l.koc?.name || '', campaigns: 0, videos: 0, views: 0, cast: 0, measured: 0, measuredCast: 0 };
      k.campaigns++;
      k.videos += l.video_url ? 1 : 0;
      k.views += l.views || 0;
      k.cast += l.cast_amount || 0;
      if (l.views && l.cast_amount) { k.measured += l.views; k.measuredCast += l.cast_amount; }
      kocs.set(l.koc_id, k);
    }
    const cast = sum((l) => l.cast_amount || 0);
    const other = (finance.get(c.id)?.expenses || []).reduce((s, e) => s + (e.amount || 0), 0);
    const revenue = finance.get(c.id)?.revenue || 0;
    return {
      id: c.id, name: c.name, brand: c.brand_name || '', status: c.status, date: dateOf(c),
      koc: ls.length, videos: sum((l) => (l.video_url ? 1 : 0)), views: sum((l) => l.views || 0),
      cast, other, paid: sum((l) => (l.advance || 0) + (l.paid || 0)), debt: sum(debtOf), revenue,
      profit: revenue ? revenue - cast - other : null, // chưa nhập doanh thu thì không tính lãi
    };
  }).sort((a, b) => b.date.localeCompare(a.date));

  const topKoc = [...kocs.values()].sort((a, b) => b.views - a.views || b.campaigns - a.campaigns).slice(0, 30)
    .map(({ measured, measuredCast, ...k }) => ({ ...k, cpm: measured ? Math.round((measuredCast / measured) * 1000) : 0 }));
  return { rows, topKoc, brands: [...new Set(camps.map((c) => c.brand_name).filter(Boolean))].sort() as string[] };
}

/** Thêm nhiều KOC từ danh sách dán vào: mỗi dòng là link hoặc tên đúng của KOC. */
export async function bulkAssign(campaignId: string, rows: { key: string; cast: number | null }[]) {
  const result = { added: 0, existed: [] as string[], notFound: [] as string[], ambiguous: [] as string[] };
  const have = await db().from(TABLES.campaignKoc).select('koc_id').eq('campaign_id', campaignId).limit(5000);
  check(have.error);
  const used = new Set(have.data!.map((r) => r.koc_id));
  for (const { key, cast } of rows) {
    const pattern = key.replace(/[\\%_]/g, '\\$&');
    const q = db().from(TABLES.koc).select('id').limit(2);
    const { data, error } = await (/^https?:\/\//i.test(key) ? q.ilike('platform_link', pattern) : q.ilike('name', pattern));
    check(error);
    if (!data!.length) result.notFound.push(key);
    else if (data!.length > 1) result.ambiguous.push(key);
    else if (used.has(data![0].id)) result.existed.push(key);
    else {
      check((await db().from(TABLES.campaignKoc).insert({ campaign_id: campaignId, koc_id: data![0].id, cast_amount: cast })).error);
      used.add(data![0].id);
      result.added++;
    }
  }
  return result;
}

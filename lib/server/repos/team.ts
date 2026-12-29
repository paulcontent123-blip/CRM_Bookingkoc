import 'server-only';
import { getSupabase, TABLES } from '../supabase';

const db = () => getSupabase();
const check = (error: { message: string } | null) => { if (error) throw new Error(error.message); };

export async function listStaff() {
  const { data, error } = await getSupabase('vn').from('users').select('id,name').eq('active', true).order('name');
  check(error);
  return data!;
}

export async function listRatings() {
  const { data, error } = await db().from('koc_ratings').select('koc_id,avg,count,late').limit(5000);
  check(error);
  return data!;
}

/** Việc đang giao cho một người. */
export async function myWork(userId: string) {
  const [campaigns, jobs, kocs] = await Promise.all([
    db().from(TABLES.campaigns).select('id,name,status,end_date').eq('owner_id', userId).order('created_at', { ascending: false }).limit(200),
    db().from('jobs').select('id,title,status,deadline').eq('owner_id', userId).order('deadline', { nullsFirst: false }).limit(200),
    db().from(TABLES.koc).select('id,name,platform_link,quote_status', { count: 'exact' }).eq('owner_id', userId).is('fee_type', null).is('cast_tt', null).is('cast_hd', null).order('name').limit(100),
  ]);
  for (const r of [campaigns, jobs, kocs]) check(r.error);
  return { campaigns: campaigns.data!, jobs: jobs.data!, quotes: kocs.data!, quoteTotal: kocs.count || 0 };
}

export async function suggestKoc(campaignId: string, f: { maxCast: number; minFollowers: number; region: string; category: string }) {
  const taken = await db().from(TABLES.campaignKoc).select('koc_id').eq('campaign_id', campaignId);
  check(taken.error);
  const used = new Set(taken.data!.map((r) => r.koc_id));
  const clean = (v: string) => v.replace(/[,()"\\{}*%_]/g, ' ').trim().slice(0, 100);
  let q = db().from(TABLES.koc).select('id,name,platform_link,followers,cast_tt,cast_hd,fee_type,region,category').neq('status', 'blacklisted');
  // Có ngân sách thì chỉ lấy KOC đã biết giá trong mức đó, hoặc nhận Free / Mẫu + Affiliate.
  if (f.maxCast) q = q.or(`and(fee_type.is.null,cast_tt.gt.0,cast_tt.lte.${f.maxCast}),and(fee_type.is.null,cast_tt.is.null,cast_hd.gt.0,cast_hd.lte.${f.maxCast}),and(fee_type.eq.range,cast_tt.lte.${f.maxCast}),fee_type.in.(free,affiliate)`);
  if (f.minFollowers) q = q.gte('followers', f.minFollowers);
  if (clean(f.region)) q = q.ilike('region', `%${clean(f.region)}%`);
  if (clean(f.category)) q = q.or(`category.ilike."%${clean(f.category)}%",tags.cs.{"${clean(f.category)}"}`);
  const [found, ratings] = await Promise.all([q.order('followers', { ascending: false, nullsFirst: false }).order('id').limit(300), listRatings()]);
  check(found.error);
  const score = new Map(ratings.map((r) => [r.koc_id, r]));
  // KOC được đánh giá tốt lên trước, sau đó đến followers; KOC từng bị chấm thấp xuống cuối.
  const rank = (id: string) => { const r = score.get(id); return r?.avg ? r.avg - 3 - r.late * 0.5 : 0; };
  return found.data!.filter((k) => !used.has(k.id)).sort((a, b) => rank(b.id) - rank(a.id) || (b.followers || 0) - (a.followers || 0)).slice(0, 15);
}

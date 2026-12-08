import 'server-only';
import { HttpError } from '../api';
import { getSupabase, TABLES } from '../supabase';
import { normLink } from './koc-duplicates';

const check = (error: { message: string } | null) => { if (error) throw new Error(error.message); };

export async function bulkSet(ids: string[], field: 'region' | 'category' | 'status', value: string) {
  const { data, error } = await getSupabase().from(TABLES.koc).update({ [field]: value }).in('id', ids).select('id');
  check(error);
  return { changed: data!.length };
}

export async function bulkAssign(ids: string[], campaignId: string) {
  const { data, error } = await getSupabase().from(TABLES.campaignKoc)
    .upsert(ids.map((koc_id) => ({ campaign_id: campaignId, koc_id })), { onConflict: 'campaign_id,koc_id', ignoreDuplicates: true })
    .select('id');
  if (error?.code === '23503') throw new HttpError(404, 'Campaign hoặc KOC không còn tồn tại.');
  check(error);
  return { changed: data!.length };
}

/** KOC đã dùng link này (so theo link đã chuẩn hoá). */
export async function findByLink(link: string, excludeId?: string) {
  const key = normLink(link);
  const found: { id: string; name: string }[] = [];
  if (!key) return found;
  for (let from = 0; ; from += 1000) {
    const { data, error } = await getSupabase().from(TABLES.koc).select('id,name,platform_link,channels').order('id').range(from, from + 999);
    check(error);
    for (const k of data!) {
      if (k.id === excludeId) continue;
      if ([k.platform_link, ...(k.channels || []).map((c: { link?: string }) => c.link)].some((l) => normLink(l) === key)) found.push({ id: k.id, name: k.name });
    }
    if (data!.length < 1000 || found.length >= 5) return found.slice(0, 5);
  }
}

export async function reminders() {
  const db = getSupabase();
  const soon = new Date(Date.now() + 7 * 86400000).toISOString().slice(0, 10);
  const [members, bbnt, camps, sheets] = await Promise.all([
    db.from(TABLES.campaignKoc).select('status,koc_id,campaign_id,koc:koc_id(name,bank_info,bank_account),campaign:campaign_id(name)').in('status', ['agreed', 'sample_sent', 'posted', 'accepted']).limit(1000),
    db.from(TABLES.documents).select('koc_id,campaign_id').eq('kind', 'bbnt'),
    db.from(TABLES.campaigns).select('name,end_date').eq('status', 'active').not('end_date', 'is', null).lte('end_date', soon).order('end_date'),
    db.from('saved_sheets').select('label,last_result'),
  ]);
  for (const r of [members, bbnt, camps, sheets]) check(r.error);
  type M = { status: string; koc_id: string; campaign_id: string; koc: { name: string; bank_info: string | null; bank_account: string | null } | null; campaign: { name: string } | null };
  const list = (members.data || []) as unknown as M[];
  const has = new Set((bbnt.data || []).flatMap((d) => [`${d.koc_id}|${d.campaign_id}`, `${d.koc_id}|null`]));
  const label = (m: M) => `${m.koc?.name} · ${m.campaign?.name}`;
  const group = (title: string, items: string[]) => ({ title, count: items.length, items: items.slice(0, 5) });
  return [
    group('Đã đăng bài nhưng chưa có BBNT', list.filter((m) => m.status === 'posted' && !has.has(`${m.koc_id}|${m.campaign_id}`) && !has.has(`${m.koc_id}|null`)).map(label)),
    group('Đã nghiệm thu, chờ thanh toán', list.filter((m) => m.status === 'accepted').map(label)),
    group('Đang hợp tác nhưng thiếu số tài khoản', list.filter((m) => !m.koc?.bank_info && !m.koc?.bank_account).map(label)),
    group('Campaign đến hạn trong 7 ngày hoặc đã quá hạn', (camps.data || []).map((c) => `${c.name} · ${c.end_date}`)),
    group('Sheet có thay đổi chờ duyệt', (sheets.data || []).filter((s) => s.last_result?.add || s.last_result?.update).map((s) => `${s.label}: ${s.last_result.add} mới, ${s.last_result.update} cần cập nhật`)),
  ].filter((g) => g.count > 0);
}

import 'server-only';
import { debtOf, todayVN } from '@/lib/tracking';
import { HttpError } from '../api';
import { getSupabase, TABLES } from '../supabase';

const table = () => getSupabase().from(TABLES.campaignKoc);

export async function saveTracking(campaignId: string, kocId: string, patch: Record<string, unknown>) {
  if (!Object.keys(patch).length) return;
  const { data, error } = await table().update(patch).eq('campaign_id', campaignId).eq('koc_id', kocId).select('id');
  if (error) throw new Error(error.message);
  if (!data?.length) throw new HttpError(404, 'KOC không có trong campaign.');
}

interface Row { cast_amount: number | null; advance: number | null; paid: number | null; pay_due: string | null; views: number | null; koc: { name: string } | null; campaign: { name: string } | null }

/** Tổng hợp tiền và view trên mọi campaign. */
export async function financeSummary() {
  const rows: Row[] = [];
  for (let from = 0; ; from += 1000) {
    const { data, error } = await table().select('cast_amount,advance,paid,pay_due,views,koc:koc_id(name),campaign:campaign_id(name)')
      .or('cast_amount.gt.0,advance.gt.0,paid.gt.0,views.gt.0').order('id').range(from, from + 999);
    if (error) throw new Error(error.message);
    rows.push(...(data as unknown as Row[]));
    if (data!.length < 1000) break;
  }
  const sum = (f: (r: Row) => number) => rows.reduce((s, r) => s + f(r), 0);
  const today = todayVN();
  const overdue = rows.filter((r) => debtOf(r) > 0 && r.pay_due && r.pay_due < today).sort((a, b) => a.pay_due!.localeCompare(b.pay_due!));
  return {
    cast: sum((r) => r.cast_amount || 0),
    paid: sum((r) => (r.advance || 0) + (r.paid || 0)),
    debt: sum(debtOf),
    views: sum((r) => r.views || 0),
    overdueCount: overdue.length,
    overdueTotal: overdue.reduce((s, r) => s + debtOf(r), 0),
    overdue: overdue.slice(0, 8).map((r) => ({ koc: r.koc?.name, campaign: r.campaign?.name, debt: debtOf(r), due: r.pay_due })),
  };
}

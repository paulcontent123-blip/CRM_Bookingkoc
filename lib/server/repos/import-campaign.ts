import 'server-only';
import { castOf, videosOf, type Work } from '@/lib/work';
import { HttpError } from '../api';
import { getSupabase, TABLES } from '../supabase';
import { importSheet, type SheetMember } from './import';

const check = (error: { message: string } | null) => { if (error) throw new Error(error.message); };

interface Member { koc_id: string; cast_amount: number | null; work: Work | null; videos: number; rounds: number }

/** Một sheet là một campaign: đồng bộ KOC trước, rồi gán vào campaign kèm giá. Không gỡ ai khỏi campaign. */
export async function importCampaign(v: { url: string; name: string; brand?: string; stage: string }, apply: boolean) {
  const db = getSupabase();
  const name = v.name.trim().normalize('NFC');
  const found = await db.from(TABLES.campaigns).select('id,name,is_list').ilike('name', name.replace(/[\\%_]/g, '\\$&'));
  check(found.error);
  if (found.data!.length > 1) throw new HttpError(409, `Có ${found.data!.length} campaign cùng tên "${name}", hãy đổi tên cho khác nhau trước.`);
  const campaign = found.data![0] ?? null;

  let members: SheetMember[] = [];
  const koc = await importSheet(v.url, apply, true, (m) => { members = m; });
  if (!members.length) throw new HttpError(400, 'Sheet không có KOC nào đưa được vào campaign.');

  const current = new Map<string, Member>();
  if (campaign) {
    for (let from = 0; ; from += 1000) {
      const { data, error } = await db.from(TABLES.campaignKoc).select('koc_id,cast_amount,work,videos,rounds').eq('campaign_id', campaign.id).order('koc_id').range(from, from + 999);
      check(error);
      for (const m of data as Member[]) current.set(m.koc_id, m);
      if (data!.length < 1000) break;
    }
  }

  // Một KOC có nhiều kênh trong sheet chỉ vào campaign một lần, công việc các kênh được cộng lại.
  const grouped = new Map<string, SheetMember>();
  for (const m of members) {
    const id = m.kocId ?? m.key;
    const first = grouped.get(id);
    if (!first) { grouped.set(id, { ...m, work: { ...m.work } }); continue; }
    for (const [k, r] of Object.entries(m.work)) {
      const had = first.work[k];
      first.work[k] = had ? { v: had.v + r.v, c: (had.c || 0) + (r.c || 0) || undefined } : r;
    }
  }

  const totals = (work: Work) => ({ work, videos: videosOf(work), rounds: Object.keys(work).length, cast_amount: castOf(work) });
  const add: (SheetMember & ReturnType<typeof totals>)[] = [];
  const changed: { kocId: string; name: string; old: { cast: number | null; videos: number; rounds: number }; new: ReturnType<typeof totals> }[] = [];
  let kept = 0;
  for (const m of grouped.values()) {
    const old = m.kocId ? current.get(m.kocId) : undefined;
    if (!old) { add.push({ ...m, ...totals(m.work) }); continue; }
    const next = totals({ ...old.work, ...m.work });
    next.cast_amount ??= old.cast_amount;
    if (next.cast_amount !== old.cast_amount || next.videos !== old.videos || next.rounds !== old.rounds) {
      changed.push({ kocId: old.koc_id, name: m.name, old: { cast: old.cast_amount, videos: old.videos, rounds: old.rounds }, new: next });
    } else kept++;
  }

  let campaignId: string | null = campaign?.id ?? null;
  if (apply) {
    if (!campaignId) {
      const { data, error } = await db.from(TABLES.campaigns).insert({ name, brand_name: v.brand?.trim() || null, status: 'active' }).select('id').single();
      check(error);
      campaignId = data!.id;
    }
    const rows = add.filter((m) => m.kocId).map((m) => ({ campaign_id: campaignId, koc_id: m.kocId, status: v.stage, cast_amount: m.cast_amount, work: m.work, videos: m.videos, rounds: m.rounds }));
    for (let i = 0; i < rows.length; i += 500) check((await db.from(TABLES.campaignKoc).insert(rows.slice(i, i + 500))).error);
    // Người đã có trong campaign: chỉ đổi giá và số lượng, giữ nguyên tiến độ và thanh toán.
    for (const c of changed) check((await db.from(TABLES.campaignKoc).update(c.new).eq('campaign_id', campaignId!).eq('koc_id', c.kocId)).error);
  }

  return {
    applied: apply,
    campaignId,
    exists: !!campaign,
    isList: !!campaign?.is_list,
    tabs: koc.tabs,
    newColumns: koc.newColumns,
    publicSheet: koc.publicSheet,
    newKoc: koc.add,
    updatedKoc: koc.update,
    conflicts: koc.conflicts,
    add: add.length,
    kept,
    members: add.slice(0, 300).map((m) => ({ key: m.key, name: m.name, price: m.cast_amount, videos: m.videos, rounds: m.rounds, isNew: !m.kocId })),
    changed: changed.slice(0, 500).map((c) => ({ kocId: c.kocId, name: c.name, old: c.old, new: { cast: c.new.cast_amount, videos: c.new.videos, rounds: c.new.rounds } })),
  };
}

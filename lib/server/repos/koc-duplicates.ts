import 'server-only';
import { HttpError } from '../api';
import { getSupabase, TABLES } from '../supabase';
import { mergeIdentity } from './identity';
import { moveFiles } from './identity-files';
import { TRACKING_FIELDS } from '@/lib/tracking';
import { castOf, videosOf, type Work } from '@/lib/work';

type Row = Record<string, any>; // eslint-disable-line @typescript-eslint/no-explicit-any
const check = (error: { message: string } | null) => { if (error) throw new Error(error.message); };

/** Chuẩn hoá link để so sánh (cùng cách với scripts/normalize-data.mjs). */
export function normLink(l?: string | null) {
  if (!l || /placeholder/i.test(l)) return '';
  const fb = l.match(/facebook\.com\/profile\.php\?(?:[^#]*&)?id=(\d+)/i); // profile.php chỉ phân biệt bằng id
  if (fb) return `facebook.com/profile.php?id=${fb[1]}`;
  const u = l.trim().toLowerCase().replace(/^https?:\/\//, '').replace(/^(www|vt|m)\./, '').split(/[?#]/)[0].replace(/\/+$/, '');
  const m = u.match(/^(tiktok\.com\/@[^/]+)/);
  const out = m ? m[1] : u;
  return out.includes('/') ? out : '';
}

async function allKoc(): Promise<Row[]> {
  const rows: Row[] = [];
  for (let from = 0; ; from += 1000) {
    const { data, error } = await getSupabase().from(TABLES.koc).select('*').order('created_at').order('id').range(from, from + 999);
    check(error);
    rows.push(...data!);
    if (data!.length < 1000) return rows;
  }
}

const filled = (r: Row) => Object.values(r).filter((v) => v !== null && v !== '' && !(Array.isArray(v) && !v.length)).length;

/** Nhóm các KOC dùng chung ít nhất một link kênh. */
export async function findDuplicateGroups() {
  const [rows, ignored] = await Promise.all([allKoc(), getSupabase().from('koc_dup_ignored').select('key')]);
  check(ignored.error);
  const skip = new Set((ignored.data || []).map((i) => i.key));
  const byLink = new Map<string, Row[]>();
  for (const r of rows) {
    const links = new Set<string>([r.platform_link, ...(r.channels || []).map((c: Row) => c.link)].map(normLink).filter(Boolean));
    for (const l of links) byLink.set(l, [...(byLink.get(l) || []), r]);
  }
  return [...byLink]
    .filter(([link, list]) => list.length > 1 && !skip.has(link))
    .map(([link, list]) => ({
      link,
      members: [...list].sort((a, b) => (b.total_campaigns - a.total_campaigns) || (filled(b) - filled(a))),
    }))
    .sort((a, b) => a.link.localeCompare(b.link));
}

export async function ignoreGroup(link: string, userId: string) {
  const { error } = await getSupabase().from('koc_dup_ignored').upsert({ key: normLink(link) || link, created_by: userId });
  check(error);
}

const SCALARS = ['status', 'platform_link', 'platform_type', 'followers', 'cast_tt', 'cast_hd', 'category', 'region', 'tinh_thanh', 'flight_schedule', 'phone', 'email', 'bank_info', 'bank_account', 'bank_holder', 'bank_branch', 'tax_id'];
const empty = (v: unknown) => v === null || v === undefined || v === '' || v === 0;
const union = (a: string[] = [], b: string[] = []) => [...new Map([...a, ...b].filter(Boolean).map((x) => [x.toLowerCase(), x])).values()];

/** Giá trị bản giữ lại luôn thắng; chỉ ô trống mới lấy từ bản bị gộp. */
function buildPatch(keep: Row, gone: Row) {
  const patch: Row = {};
  for (const f of SCALARS) if (empty(keep[f]) && !empty(gone[f])) patch[f] = gone[f];
  const seen = new Set((keep.channels || []).map((c: Row) => normLink(c.link)).filter(Boolean));
  const extra = (gone.channels || []).filter((c: Row) => { const n = normLink(c.link); return !n || !seen.has(n); });
  if (extra.length) patch.channels = [...(keep.channels || []), ...extra];
  const notes = [keep.notes, gone.notes].filter((n) => n && n.trim());
  if (notes.length === 2 && notes[0].trim() !== notes[1].trim()) patch.notes = `${notes[0]}\n---\n${notes[1]}`;
  else if (!keep.notes && gone.notes) patch.notes = gone.notes;
  for (const f of ['tags', 'past_brands', 'source_sheets']) {
    const u = union(keep[f], gone[f]);
    if (u.length !== (keep[f] || []).length) patch[f] = u;
  }
  return patch;
}

interface WorkRow { campaign_id: string; koc_id: string; work: Work | null; videos: number; rounds: number; cast_amount: number | null }

/**
 * Cộng số đợt, số video của bản bị gộp vào bản giữ lại. Đợt giống nhau (cùng một sheet) chỉ tính một lần,
 * lấy số lớn hơn, vì hai bản trùng thường được tạo từ cùng một dòng.
 */
export function combineWork(rows: WorkRow[], keepId: string) {
  return rows.filter((r) => r.koc_id !== keepId).map((gone) => {
    const keep = rows.find((r) => r.koc_id === keepId && r.campaign_id === gone.campaign_id);
    const work: Work = { ...gone.work };
    for (const [k, r] of Object.entries(keep?.work || {})) work[k] = { v: Math.max(r.v, work[k]?.v || 0), c: r.c ?? work[k]?.c };
    const more = Object.keys(work).length > Object.keys(keep?.work || {}).length;
    return {
      campaign_id: gone.campaign_id,
      work,
      videos: Math.max(videosOf(work), keep?.videos || 1, gone.videos),
      rounds: Math.max(Object.keys(work).length, keep?.rounds || 1, gone.rounds),
      // Có thêm đợt mới thì cộng tiền các đợt; không thì giữ giá đang có.
      cast_amount: (more ? castOf(work) : null) ?? keep?.cast_amount ?? gone.cast_amount,
    };
  });
}

export async function mergeKoc(keepId: string, removeIds: string[], userId: string) {
  const db = getSupabase();
  let merged = 0;
  for (const removeId of removeIds) {
    const { data, error } = await db.from(TABLES.koc).select('*').in('id', [keepId, removeId]);
    check(error);
    const keep = data!.find((r) => r.id === keepId);
    const gone = data!.find((r) => r.id === removeId);
    if (!keep || !gone) throw new HttpError(404, 'Một trong các KOC không còn tồn tại, hãy tải lại danh sách.');
    // Chuyển job của bản bị gộp sang bản giữ lại (xóa KOC sẽ xóa luôn dòng job_koc).
    const jobs = await db.from('job_koc').select('job_id,status').eq('koc_id', removeId);
    check(jobs.error);
    if (jobs.data!.length) {
      check((await db.from('job_koc').upsert(jobs.data!.map((j) => ({ ...j, koc_id: keepId })), { onConflict: 'job_id,koc_id', ignoreDuplicates: true })).error);
    }
    const tracked = await db.from(TABLES.campaignKoc).select(`campaign_id,${TRACKING_FIELDS.join(',')}`).eq('koc_id', removeId);
    check(tracked.error);
    const work = await db.from(TABLES.campaignKoc).select('campaign_id,koc_id,work,videos,rounds,cast_amount').in('koc_id', [keepId, removeId]);
    check(work.error);
    await mergeIdentity(keepId, removeId);
    await moveFiles(keepId, removeId);
    const { error: e2 } = await db.rpc('merge_koc', { p_keep: keepId, p_remove: removeId, p_patch: buildPatch(keep, gone), p_user: userId });
    check(e2);
    for (const t of (tracked.data || []) as unknown as Record<string, unknown>[]) {
      for (const f of TRACKING_FIELDS) {
        if (t[f] == null) continue;
        check((await db.from(TABLES.campaignKoc).update({ [f]: t[f] }).eq('campaign_id', t.campaign_id as string).eq('koc_id', keepId).is(f, null)).error);
      }
    }
    for (const w of combineWork(work.data as WorkRow[], keepId)) {
      const { campaign_id, ...patch } = w;
      check((await db.from(TABLES.campaignKoc).update(patch).eq('campaign_id', campaign_id).eq('koc_id', keepId)).error);
    }
    // merge_koc không biết cột phí mới: chuyển sang bản giữ lại nếu bản này chưa có giá.
    if (!keep.fee_type && !keep.cast_tt && gone.fee_type) {
      check((await db.from(TABLES.koc).update({ fee_type: gone.fee_type, cast_tt: gone.cast_tt, fee_max: gone.fee_max, fee_note: gone.fee_note }).eq('id', keepId)).error);
    }
    if (!keep.channel_kind && gone.channel_kind) check((await db.from(TABLES.koc).update({ channel_kind: gone.channel_kind }).eq('id', keepId)).error);
    merged++;
  }
  return { merged };
}

/** Nhóm "an toàn": đúng 2 KOC, cùng tên và cùng loại. Mỗi lần gộp tối đa 15 nhóm để không quá thời gian máy chủ. */
export async function mergeSafe(apply: boolean, userId: string) {
  const used = new Set<string>();
  const safe = (await findDuplicateGroups()).filter(({ members }) => {
    const ok = members.length === 2
      && members[0].name.trim().toLowerCase() === members[1].name.trim().toLowerCase()
      && members[0].koc_type === members[1].koc_type
      && !members.some((m) => used.has(m.id));
    if (ok) members.forEach((m) => used.add(m.id));
    return ok;
  });
  const items = safe.map((g) => ({ link: g.link, name: g.members[0].name }));
  if (!apply) return { merged: 0, remaining: safe.length, items };
  let merged = 0;
  for (const g of safe.slice(0, 15)) merged += (await mergeKoc(g.members[0].id, [g.members[1].id], userId)).merged;
  return { merged, remaining: safe.length - merged, items: [] };
}

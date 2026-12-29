import 'server-only';
import { IDENTITY_FIELDS, IDENTITY_LABELS, type KocIdentity } from '@/lib/identity';
import { HttpError } from '../api';
import { readSpreadsheet } from '../google-sheets';
import { mergeTabs, NUMBER_FIELDS, TEXT_FIELDS, type Round, type SheetRecord } from '../sheet-parse';
import { getSupabase, TABLES } from '../supabase';
import { getIdentities, saveIdentities } from './identity';
import { normLink } from './koc-duplicates';

const check = (error: { message: string } | null) => { if (error) throw new Error(error.message); };

const LABELS: Record<string, string> = {
  name: 'Tên', followers: 'Followers', cast_tt: 'Cast TT', cast_hd: 'Cast HĐ', phone: 'SĐT', email: 'Email', bank_info: 'Tài khoản NH', ...IDENTITY_LABELS,
};

interface Channel { link?: string; followers?: number | null; cast_tt?: number | null; cast_hd?: number | null }
interface Existing {
  id: string; name: string; followers: number | null; cast_tt: number | null; cast_hd: number | null;
  phone: string | null; email: string | null; bank_info: string | null; bank_account: string | null; fee_type: string | null;
  platform_link: string | null; channels: Channel[] | null;
}

/** link đã chuẩn hoá -> KOC; null nếu nhiều KOC cùng dùng link (không tự cập nhật được). */
async function existingLinks() {
  const seen = new Map<string, Existing | null>();
  for (let from = 0; ; from += 1000) {
    const { data, error } = await getSupabase().from(TABLES.koc)
      .select('id,name,followers,cast_tt,cast_hd,phone,email,bank_info,bank_account,fee_type,platform_link,channels').order('id').range(from, from + 999);
    check(error);
    for (const k of data as Existing[]) for (const l of [k.platform_link, ...(k.channels || []).map((c) => c.link)]) { const n = normLink(l); if (n) seen.set(n, seen.has(n) && seen.get(n)?.id !== k.id ? null : k); }
    if (data!.length < 1000) return seen;
  }
}

const platformOf = (key: string) => ['instagram', 'threads', 'youtube', 'facebook'].find((p) => key.startsWith(p)) ?? 'tiktok';
const identityOf = (r: SheetRecord): KocIdentity => ({ ...Object.fromEntries(IDENTITY_FIELDS.filter((f) => r[f]).map((f) => [f, r[f]])), ...(r.extra && { extra: r.extra }) });

function newKoc(r: SheetRecord, url: string) {
  const platform = platformOf(r.key);
  const link = /^https?:\/\//i.test(r.link) ? r.link : `https://${r.link}`;
  const price = { followers: r.followers ?? null, cast_tt: r.cast_tt ?? null, cast_hd: r.cast_hd ?? null };
  return {
    name: r.name || 'KOC Import',
    platform_link: link,
    platform_type: platform,
    ...price,
    phone: r.phone ?? null,
    email: r.email ?? null,
    bank_info: r.bank_info ?? null,
    channels: [{ platform, link, ...price }],
    koc_type: 'standard',
    status: 'active',
    source_sheets: [url.slice(0, 500)],
  };
}

/** Người trong sheet kèm id KOC (null: KOC mới, chưa được tạo vì đang xem trước). */
export interface SheetMember { kocId: string | null; key: string; name: string; work: Record<string, Round> }

export async function importSheet(url: string, apply: boolean, updateExisting = false, collect?: (members: SheetMember[]) => void) {
  const { useApi, tabs } = await readSpreadsheet(url);
  const sheet = mergeTabs(tabs);
  if (!sheet.tabs.length) throw new HttpError(400, 'Không tìm thấy cột "Link" (hoặc "Link TikTok", "LINK KOC") trong 10 dòng đầu của sheet.');
  if (sheet.records.length > 5000) throw new HttpError(400, 'Mỗi lần nhập tối đa 5000 dòng.');

  const existing = await existingLinks();
  const fresh: SheetRecord[] = [];
  const conflicts: { name: string; link: string }[] = [];
  // Một KOC có thể có nhiều kênh cùng nằm trong sheet: gom theo id.
  const matched = new Map<string, { koc: Existing; records: SheetRecord[] }>();
  for (const r of sheet.records) {
    if (!existing.has(r.key)) { fresh.push(r); continue; }
    const koc = existing.get(r.key);
    if (!koc) { conflicts.push({ name: r.name || r.key, link: r.link }); continue; }
    const entry = matched.get(koc.id) ?? { koc, records: [] };
    entry.records.push(r);
    matched.set(koc.id, entry);
  }

  const hasIdentity = sheet.records.some((r) => Object.keys(identityOf(r)).length);
  const identities = hasIdentity ? await getIdentities([...matched.keys()]) : new Map<string, KocIdentity>();

  const updates = [...matched.values()].flatMap(({ koc, records }) => {
    const patch: Record<string, unknown> = {};
    const identity: KocIdentity = {};
    const fields: { label: string; old: string | number | null; new: string | number }[] = [];
    let channels = koc.channels || [];
    const note = (f: string, old: string | number | null | undefined, value: string | number) => fields.push({ label: LABELS[f], old: old ?? null, new: value });

    // Sheet có giá trị thì lấy theo sheet; ô trống không xoá dữ liệu đang có.
    for (const r of records) {
      for (const f of NUMBER_FIELDS) {
        const value = r[f];
        if (!value) continue;
        // Sheet ghi một mức giá cụ thể thì thay cho kiểu "khoảng giá", "thỏa thuận"...
        const replaceFee = f === 'cast_tt' && !!koc.fee_type;
        if (value === koc[f] && !replaceFee) continue;
        note(f, koc[f], value);
        patch[f] = value;
        if (replaceFee) Object.assign(patch, { fee_type: null, fee_max: null, fee_note: null });
        channels = channels.map((c) => (normLink(c.link) === r.key ? { ...c, [f]: value } : c));
        patch.channels = channels;
      }
      for (const f of TEXT_FIELDS) {
        const value = r[f];
        if (!value || value === (koc[f] ?? '').trim().normalize('NFC')) continue;
        note(f, koc[f], value);
        patch[f] = value;
        // Sheet ghi tài khoản thành một ô: xoá các ô tách cũ để màn hình không hiện số tài khoản cũ.
        if (f === 'bank_info') Object.assign(patch, { bank_account: null, bank_holder: null, bank_branch: null });
      }
      for (const f of IDENTITY_FIELDS) {
        const value = r[f];
        const old = identities.get(koc.id)?.[f];
        if (!value || value === old) continue;
        note(f, old, value);
        identity[f] = value;
      }
      for (const [column, value] of Object.entries(r.extra || {})) {
        const old = identity.extra ?? identities.get(koc.id)?.extra ?? {};
        if (old[column] === value) continue;
        fields.push({ label: column, old: old[column] ?? null, new: value });
        identity.extra = { ...old, [column]: value };
      }
    }
    return fields.length ? [{ koc, patch, identity, fields }] : [];
  });

  const newIds = new Map<string, string>();
  if (apply) {
    const db = getSupabase();
    const identityRows: (KocIdentity & { koc_id: string })[] = [];
    if (fresh.length) {
      const { data, error } = await db.from(TABLES.koc).insert(fresh.map((r) => newKoc(r, url))).select('id,platform_link');
      check(error);
      const byKey = new Map(fresh.map((r) => [r.key, identityOf(r)]));
      for (const k of data!) {
        newIds.set(normLink(k.platform_link), k.id);
        const identity = byKey.get(normLink(k.platform_link));
        if (identity && Object.keys(identity).length) identityRows.push({ koc_id: k.id, ...identity });
      }
    }
    if (updateExisting) {
      for (const u of updates) {
        if (Object.keys(u.patch).length) check((await db.from(TABLES.koc).update(u.patch).eq('id', u.koc.id)).error);
        if (Object.keys(u.identity).length) identityRows.push({ ...identities.get(u.koc.id), ...u.identity, koc_id: u.koc.id });
      }
    }
    if (identityRows.length) await saveIdentities(identityRows);
  }

  // Khoá đợt gắn với từng sheet: đồng bộ lại cùng sheet thì ghi đè, sheet khác thì cộng thêm.
  const sheetId = url.match(/\/d\/([A-Za-z0-9_-]+)/)?.[1] ?? url;
  // Có tab TRACKING thì chỉ người trong tab đó là đã làm; không có thì lấy cả sheet.
  collect?.(sheet.records.filter((r) => (!sheet.tracked || sheet.tracked.has(r.key)) && existing.get(r.key) !== null).map((r) => ({
    kocId: existing.get(r.key)?.id ?? newIds.get(r.key) ?? null,
    key: r.key,
    name: r.name || existing.get(r.key)?.name || 'KOC Import',
    work: Object.fromEntries(Object.entries(sheet.work.get(r.key)!).map(([n, done]) => [`${sheetId}#${n}`, done])),
  })));

  return {
    applied: apply,
    tabs: sheet.tabs.filter(Boolean),
    newColumns: [...new Set(sheet.records.flatMap((r) => Object.keys(r.extra || {})))],
    publicSheet: !useApi,
    total: sheet.total,
    add: fresh.length,
    already: matched.size,
    repeated: sheet.repeated,
    noLink: sheet.noLink,
    update: updates.length,
    changes: updates.slice(0, 500).map((u) => ({ id: u.koc.id, name: u.koc.name, fields: u.fields })),
    conflicts: conflicts.slice(0, 200),
    preview: fresh.slice(0, 200).map((r) => ({ name: r.name || 'KOC Import', platform_link: r.link, followers: r.followers ?? null, cast_tt: r.cast_tt ?? null, cast_hd: r.cast_hd ?? null })),
  };
}

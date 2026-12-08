import 'server-only';
import Papa from 'papaparse';
import { normalizePlatformUrl, parseFollowers } from '@/lib/format';
import { HttpError } from '../api';
import { getSupabase, TABLES } from '../supabase';
import { normLink } from './koc-duplicates';

const check = (error: { message: string } | null) => { if (error) throw new Error(error.message); };

const COLUMNS = {
  name: ['tên', 'name', 'tên koc'],
  link: ['link tiktok', 'link koc', 'platform', 'link'],
  followers: ['followers', 'follower'],
  cast: ['cast tt', 'giá cast/vid', 'cast'],
};
const pick = (row: Record<string, string>, names: string[]) => {
  for (const [k, v] of Object.entries(row)) if (names.includes(k.trim().toLowerCase().normalize('NFC')) && v?.trim()) return v.trim();
  return '';
};

/** Nhận mọi dạng link Google Sheets; chỉ tải từ docs.google.com với ID đã tách ra. */
async function readSheet(url: string) {
  const id = url.match(/^https:\/\/docs\.google\.com\/spreadsheets\/d\/([A-Za-z0-9_-]{20,})/)?.[1];
  if (!id) throw new HttpError(400, 'Đây không phải link Google Sheets (https://docs.google.com/spreadsheets/d/...).');
  const gid = url.match(/[?#&]gid=(\d+)/)?.[1];
  const res = await fetch(`https://docs.google.com/spreadsheets/d/${id}/export?format=csv${gid ? `&gid=${gid}` : ''}`, { cache: 'no-store', signal: AbortSignal.timeout(15000) })
    .catch(() => { throw new HttpError(502, 'Không kết nối được Google Sheets, hãy thử lại.'); });
  if (!res.ok || !res.headers.get('content-type')?.includes('text/csv')) {
    throw new HttpError(400, 'Không đọc được sheet. Hãy mở quyền "Bất kỳ ai có đường liên kết" (Người xem) rồi thử lại.');
  }
  const text = await res.text();
  if (text.length > 3_000_000) throw new HttpError(400, 'Sheet quá lớn (tối đa khoảng 3 MB).');
  return Papa.parse<Record<string, string>>(text, { header: true, skipEmptyLines: 'greedy' });
}

interface Existing { id: string; name: string; followers: number | null; cast_tt: number | null; channels: { link?: string; followers?: number | null; cast_tt?: number | null }[] }

/** link đã chuẩn hoá -> KOC; null nếu nhiều KOC cùng dùng link (không tự cập nhật được). */
async function existingLinks() {
  const seen = new Map<string, Existing | null>();
  for (let from = 0; ; from += 1000) {
    const { data, error } = await getSupabase().from(TABLES.koc).select('id,name,followers,cast_tt,platform_link,channels').order('id').range(from, from + 999);
    check(error);
    for (const k of data!) for (const l of [k.platform_link, ...(k.channels || []).map((c: { link?: string }) => c.link)]) { const n = normLink(l); if (n) seen.set(n, seen.has(n) && seen.get(n)?.id !== k.id ? null : k); }
    if (data!.length < 1000) return seen;
  }
}

export async function importSheet(url: string, apply: boolean, updateExisting = false) {
  const { data, meta } = await readSheet(url);
  const headers = (meta.fields || []).map((f) => f.trim().toLowerCase().normalize('NFC'));
  if (!headers.some((h) => COLUMNS.link.includes(h))) throw new HttpError(400, 'Sheet thiếu cột "Link TikTok" (hoặc "LINK KOC") ở dòng đầu tiên.');
  if (data.length > 5000) throw new HttpError(400, 'Mỗi lần nhập tối đa 5000 dòng.');

  const existing = await existingLinks();
  const inSheet = new Set<string>();
  const updates: { koc: Existing; key: string; followers?: number; cast_tt?: number }[] = [];
  let noLink = 0, already = 0, repeated = 0;
  const rows = data.flatMap((row) => {
    const link = normalizePlatformUrl(pick(row, COLUMNS.link)).slice(0, 500);
    const key = normLink(link);
    if (!key) { noLink++; return []; }
    if (inSheet.has(key)) { repeated++; return []; }
    inSheet.add(key);
    if (existing.has(key)) {
      already++;
      const koc = existing.get(key);
      const followers = parseFollowers(pick(row, COLUMNS.followers));
      const cast = parseFollowers(pick(row, COLUMNS.cast));
      // Ô trống trong sheet không xoá dữ liệu đang có.
      const change = { ...(followers && followers !== koc?.followers ? { followers } : {}), ...(cast && cast !== koc?.cast_tt ? { cast_tt: cast } : {}) };
      if (koc && Object.keys(change).length) updates.push({ koc, key, ...change });
      return [];
    }
    return [{
      name: (pick(row, COLUMNS.name) || 'KOC Import').slice(0, 200),
      platform_link: /^https?:\/\//i.test(link) ? link : `https://${link}`,
      platform_type: key.startsWith('instagram') ? 'instagram' : key.startsWith('threads') ? 'threads' : key.startsWith('youtube') ? 'youtube' : key.startsWith('facebook') ? 'facebook' : 'tiktok',
      followers: parseFollowers(pick(row, COLUMNS.followers)),
      cast_tt: parseFollowers(pick(row, COLUMNS.cast)),
    }];
  });

  if (apply && rows.length) {
    check((await getSupabase().from(TABLES.koc).insert(rows.map((r) => ({
      ...r,
      channels: [{ platform: r.platform_type, link: r.platform_link, followers: r.followers, cast_tt: r.cast_tt }],
      koc_type: 'standard',
      status: 'active',
      source_sheets: [url.slice(0, 80)],
    })))).error);
  }
  if (apply && updateExisting) {
    for (const u of updates) {
      const change = { ...(u.followers ? { followers: u.followers } : {}), ...(u.cast_tt ? { cast_tt: u.cast_tt } : {}) };
      const channels = (u.koc.channels || []).map((c) => (normLink(c.link) === u.key ? { ...c, ...change } : c));
      check((await getSupabase().from(TABLES.koc).update({ ...change, channels }).eq('id', u.koc.id)).error);
    }
  }
  const changes = updates.slice(0, 200).map((u) => ({ id: u.koc.id, name: u.koc.name, followers: u.followers ? [u.koc.followers, u.followers] : null, cast_tt: u.cast_tt ? [u.koc.cast_tt, u.cast_tt] : null }));
  return { applied: apply, update: updates.length, changes, total: data.length, add: rows.length, already, repeated, noLink, preview: rows.slice(0, 200) };
}

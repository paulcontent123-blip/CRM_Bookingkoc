import { normalizePlatformUrl, parseFollowers } from '@/lib/format';
import { IDENTITY_FIELDS } from '@/lib/identity';
import { PRIORITY_TAB, type SheetCell, type SheetTab } from './google-sheets';
import { normLink } from './repos/koc-duplicates';

const COLUMNS = {
  name: ['tên', 'name', 'tên koc'],
  link: ['link tiktok', 'link koc', 'link', 'platform'],
  followers: ['followers', 'follower'],
  // Cast thực tế chỉ lấy từ cột ghi rõ; cột "cast" chung được hiểu là cast hợp đồng.
  cast_tt: ['cast tt', 'cast thực tế', 'cast internal', 'giá internal', 'internal'],
  cast_hd: ['cast hđ', 'cast hd', 'cast hợp đồng', 'cast', 'giá cast/vid'],
  phone: ['sđt', 'số điện thoại', 'phone'],
  email: ['email'],
  bank_info: ['tài khoản ngân hàng', 'stk'],
  legal_name: ['họ và tên', 'họ tên'],
  id_number: ['số cccd', 'cccd'],
  id_issue_date: ['ngày cấp'],
  id_issue_place: ['nơi cấp'],
  address: ['địa chỉ'],
  id_photo_url: ['ảnh cccd'],
  signature_url: ['chữ ký mẫu'],
  authorization_url: ['guq', 'giấy uỷ quyền', 'giấy ủy quyền'],
  videos: ['số video', 'số lượng video', 'sl video', 'số clip'],
  round: ['đợt', 'đợt làm'],
};
type Column = keyof typeof COLUMNS;

export const NUMBER_FIELDS = ['followers', 'cast_tt', 'cast_hd'] as const;
export const TEXT_FIELDS = ['name', 'phone', 'email', 'bank_info'] as const;

export type SheetRecord = { link: string; key: string }
  & Partial<Record<(typeof NUMBER_FIELDS)[number], number>>
  & Partial<Record<(typeof TEXT_FIELDS)[number] | (typeof IDENTITY_FIELDS)[number], string>>
  & { extra?: Record<string, string> };

// Cột đã biết (kể cả cột không lấy vì đã có cột ưu tiên hơn) và cột số thứ tự thì không phải cột mới.
const KNOWN = new Set([...Object.values(COLUMNS).flat(), 'stt', 'tt', 'no', 'no.', '#']);

const header = (c: SheetCell) => c.text.trim().replace(/\s+/g, ' ').toLowerCase().normalize('NFC');

/** Tên cột không nhất thiết ở dòng 1 (sheet thường có dòng tiêu đề phía trên). */
function findHeader(rows: SheetCell[][]) {
  for (let i = 0; i < Math.min(rows.length, 10); i++) {
    const names = rows[i].map(header);
    if (!names.some((n) => COLUMNS.link.includes(n))) continue;
    const index: Partial<Record<Column, number>> = {};
    for (const [field, aliases] of Object.entries(COLUMNS) as [Column, string[]][]) {
      // Tên đứng trước trong danh sách được ưu tiên.
      const at = aliases.map((a) => names.indexOf(a)).find((i) => i >= 0) ?? -1;
      if (at >= 0) index[field] = at;
    }
    const extra = names.flatMap((n, at) => (n && !KNOWN.has(n) ? [{ at, label: rows[i][at].text.trim().replace(/\s+/g, ' ').normalize('NFC').slice(0, 100) }] : [])).slice(0, 40);
    return { row: i, index, extra };
  }
  return null;
}

function toRecord(row: SheetCell[], index: Partial<Record<Column, number>>, extra: { at: number; label: string }[]): SheetRecord | null {
  const cell = (f: Column) => (index[f] === undefined ? undefined : row[index[f]!]);
  const text = (f: Column) => cell(f)?.text.trim().normalize('NFC') || '';
  const linkText = text('link');
  const link = normalizePlatformUrl(linkText.includes('.') ? linkText : cell('link')?.link || linkText).slice(0, 500);
  const key = normLink(link);
  if (!key) return null;

  const record: SheetRecord = { link, key };
  for (const f of NUMBER_FIELDS) {
    const n = parseFollowers(text(f));
    if (n) record[f] = n;
  }
  for (const f of [...TEXT_FIELDS, ...IDENTITY_FIELDS]) {
    // Cột ảnh/chữ ký/uỷ quyền: ưu tiên link Drive, không có thì giữ tên hiển thị.
    const value = f === 'id_photo_url' || f === 'signature_url' || f === 'authorization_url' ? cell(f)?.link || text(f) : text(f);
    if (value) record[f] = value.slice(0, f === 'name' ? 200 : 500);
  }
  const more = extra.flatMap(({ at, label }) => {
    const value = (row[at]?.link || row[at]?.text.trim().normalize('NFC') || '').slice(0, 500);
    return value ? [[label, value]] : [];
  });
  if (more.length) record.extra = Object.fromEntries(more);
  return record;
}

/** Việc đã làm trong một đợt: số video và tiền của đợt đó (nếu sheet có ghi). */
export interface Round { v: number; c?: number }

const roundOf = (title: string) => Number(title.normalize('NFC').match(/đợt\s*0*(\d+)/i)?.[1] || 1);
const price = (r: SheetRecord) => r.cast_tt ?? r.cast_hd;

/** Gộp các tab theo link. Ô trống không đè; tab TRACKING đè lên tab khác. */
export function mergeTabs(tabs: SheetTab[]) {
  const records = new Map<string, SheetRecord>();
  const used: string[] = [];
  let tracked: Set<string> | null = null; // link có trong tab TRACKING (đã làm thật)
  let total = 0, noLink = 0, repeated = 0;
  const work = new Map<string, Record<number, Round>>(); // chỉ tính từ tab TRACKING
  const quoted = new Map<string, Record<number, number>>(); // giá theo đợt ở tab báo phí
  const ordered = [...tabs].sort((a, b) => Number(PRIORITY_TAB.test(a.title)) - Number(PRIORITY_TAB.test(b.title)));
  for (const tab of ordered) {
    const head = findHeader(tab.rows);
    if (!head) continue;
    used.push(tab.title);
    const inTab = new Set<string>();
    for (const row of tab.rows.slice(head.row + 1)) {
      if (!row.some((c) => c.text.trim())) continue;
      total++;
      const record = toRecord(row, head.index, head.extra);
      if (!record) { noLink++; continue; }
      const tracking = PRIORITY_TAB.test(tab.title);
      const cell = (name: Column) => (head.index[name] === undefined ? '' : row[head.index[name]!]?.text.trim() || '');
      const round = Number(cell('round').match(/\d+/)?.[0]) || roundOf(tab.title);
      if (tracking) {
        // Mỗi dòng trong TRACKING là một lần làm, trừ khi sheet ghi sẵn số video.
        const rounds = work.get(record.key) ?? {};
        const done = rounds[round] ?? { v: 0 };
        done.v += Number(cell('videos').match(/\d+/)?.[0]) || 1;
        if (price(record)) done.c = (done.c || 0) + price(record)!;
        rounds[round] = done;
        work.set(record.key, rounds);
      } else if (price(record)) quoted.set(record.key, { ...quoted.get(record.key), [round]: price(record)! });
      if (inTab.has(record.key)) { repeated++; continue; }
      inTab.add(record.key);
      const before = records.get(record.key);
      const extra = { ...before?.extra, ...record.extra };
      records.set(record.key, { ...before, ...record, ...(Object.keys(extra).length && { extra }) });
      if (tracking) (tracked ??= new Set()).add(record.key);
    }
  }
  // Đợt không ghi tiền ở TRACKING: lấy giá báo phí cùng đợt, không có thì giá báo mới nhất.
  for (const [key, record] of records) {
    const rounds = work.get(key) ?? { 1: { v: 1 } };
    for (const [n, done] of Object.entries(rounds)) done.c ??= quoted.get(key)?.[Number(n)] ?? price(record);
    work.set(key, rounds);
  }
  return { records: [...records.values()], work, tracked, tabs: used, total, noLink, repeated };
}

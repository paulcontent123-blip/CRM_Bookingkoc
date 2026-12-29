import { normalizePlatformUrl, parseFollowers } from '@/lib/format';
import { IDENTITY_FIELDS } from '@/lib/identity';
import { PRIORITY_TAB, type SheetCell, type SheetTab } from './google-sheets';
import { normLink } from './repos/koc-duplicates';

const COLUMNS = {
  name: ['tên', 'name', 'tên koc'],
  link: ['link tiktok', 'link koc', 'platform', 'link'],
  followers: ['followers', 'follower'],
  cast_tt: ['cast tt', 'giá cast/vid', 'cast'],
  cast_hd: ['cast hđ', 'cast hd'],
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
};
type Column = keyof typeof COLUMNS;

export const NUMBER_FIELDS = ['followers', 'cast_tt', 'cast_hd'] as const;
export const TEXT_FIELDS = ['name', 'phone', 'email', 'bank_info'] as const;

export type SheetRecord = { link: string; key: string }
  & Partial<Record<(typeof NUMBER_FIELDS)[number], number>>
  & Partial<Record<(typeof TEXT_FIELDS)[number] | (typeof IDENTITY_FIELDS)[number], string>>;

const header = (c: SheetCell) => c.text.trim().replace(/\s+/g, ' ').toLowerCase().normalize('NFC');

/** Tên cột không nhất thiết ở dòng 1 (sheet thường có dòng tiêu đề phía trên). */
function findHeader(rows: SheetCell[][]) {
  for (let i = 0; i < Math.min(rows.length, 10); i++) {
    const names = rows[i].map(header);
    if (!names.some((n) => COLUMNS.link.includes(n))) continue;
    const index: Partial<Record<Column, number>> = {};
    for (const [field, aliases] of Object.entries(COLUMNS) as [Column, string[]][]) {
      const at = names.findIndex((n) => aliases.includes(n));
      if (at >= 0) index[field] = at;
    }
    return { row: i, index };
  }
  return null;
}

function toRecord(row: SheetCell[], index: Partial<Record<Column, number>>): SheetRecord | null {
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
    // Cột ảnh/chữ ký: ưu tiên link Drive, không có thì giữ tên hiển thị.
    const value = f === 'id_photo_url' || f === 'signature_url' ? cell(f)?.link || text(f) : text(f);
    if (value) record[f] = value.slice(0, f === 'name' ? 200 : 500);
  }
  return record;
}

/** Gộp các tab theo link. Ô trống không đè; tab TRACKING đè lên tab khác. */
export function mergeTabs(tabs: SheetTab[]) {
  const records = new Map<string, SheetRecord>();
  const used: string[] = [];
  let total = 0, noLink = 0, repeated = 0;
  const ordered = [...tabs].sort((a, b) => Number(PRIORITY_TAB.test(a.title)) - Number(PRIORITY_TAB.test(b.title)));
  for (const tab of ordered) {
    const head = findHeader(tab.rows);
    if (!head) continue;
    used.push(tab.title);
    const inTab = new Set<string>();
    for (const row of tab.rows.slice(head.row + 1)) {
      if (!row.some((c) => c.text.trim())) continue;
      total++;
      const record = toRecord(row, head.index);
      if (!record) { noLink++; continue; }
      if (inTab.has(record.key)) { repeated++; continue; }
      inTab.add(record.key);
      records.set(record.key, { ...records.get(record.key), ...record });
    }
  }
  return { records: [...records.values()], tabs: used, total, noLink, repeated };
}

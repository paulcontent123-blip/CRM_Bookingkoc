/** Tách ô "tài khoản ngân hàng" viết tự do thành số TK, ngân hàng, chủ TK, chi nhánh. Không đoán: không chắc thì để trống. */
export interface Bank { account: string; bank: string; holder: string; branch: string }

// [tên hiển thị, các cách viết (không dấu, chữ thường)]
const BANKS: [string, string][] = [
  ['Vietcombank', 'vietcombank|vcb|ngoai thuong'], ['VietinBank', 'vietinbank|viettinbank|cong thuong'], ['BIDV', 'bidv'],
  ['Agribank', 'agribank|nong nghiep'], ['Techcombank', 'techcombank|tech com bank|tcb'], ['MB Bank', 'mbbank|mb bank|mb|quan doi(?: mb)?'],
  ['ACB', 'acb|a chau'], ['VPBank', 'vpbank|vp bank'], ['TPBank', 'tpbank|tp bank|tien phong bank'], ['Sacombank', 'sacombank'],
  ['HDBank', 'hdbank|hd bank'], ['VIB', 'vib'], ['SHB', 'shb'], ['OCB', 'ocb|phuong dong'], ['MSB', 'msb|maritime ?bank'],
  ['SeABank', 'seabank|sea bank'], ['Eximbank', 'eximbank'], ['SCB', 'scb'], ['LPBank', 'lpbank|lp bank|lienvietpostbank|lien viet(?: post ?bank)?'],
  ['Nam A Bank', 'nam ?a ?bank'], ['ABBank', 'abbank|abbank|ab bank'], ['BacABank', 'bac ?a ?bank'], ['VietABank', 'viet ?a ?bank'],
  ['PVcomBank', 'pvcombank'], ['KienlongBank', 'kien ?long ?bank'], ['BaoVietBank', 'bao ?viet ?bank'], ['VietBank', 'vietbank'],
  ['NCB', 'ncb'], ['PGBank', 'pg ?bank'], ['Shinhan Bank', 'shinhan(?: ?bank)?'], ['Woori Bank', 'woori(?: ?bank)?'], ['HSBC', 'hsbc'],
  ['UOB', 'uob'], ['Cake', 'cake(?: by vpbank)?'], ['Timo', 'timo'],
];

// Bỏ dấu từng ký tự để vị trí trong chuỗi không dấu trùng với chuỗi gốc.
const plain = (s: string) => [...s].map((c) => c.normalize('NFD')[0].toLowerCase().replace('đ', 'd')[0]).join('');
const find = (line: string, pattern: string) => {
  const m = new RegExp(`(?<![a-z0-9])(?:${pattern})(?![a-z0-9])`).exec(plain(line));
  return m ? { at: m.index, end: m.index + m[0].length } : null;
};
const cut = (line: string, at: number, end: number) => `${line.slice(0, at)} \n ${line.slice(end)}`;
const trim = (s: string) => s.replace(/^[\s:;,.\-–—|()/&]+|[\s:;,.\-–—|(/&]+$/g, '').replace(/\s+/g, ' ');

const HOLDER = 'ho (?:va )?ten chu (?:tk|tai khoan)|ten chu (?:tk|tai khoan)|chu (?:tk|tai khoan|the)|ctk|ten (?:tk|tai khoan)|ten nguoi thu huong|nguoi thu huong|ho (?:va )?ten';
const LABELS = 'so tai khoan(?: \\(stk\\))?|tai khoan so|\\(?stk\\)?|so tk|ten ngan hang|ngan hang(?: & chi nhanh phat hanh)?|ten nh|nh|mo tai|tai|bank';

export function parseBank(text?: string | null): Bank {
  const out: Bank = { account: '', bank: '', holder: '', branch: '' };
  if (!text) return out;
  let lines = text.normalize('NFC').split(/\r?\n/).map((l) => l.trim()).filter(Boolean);

  // Số tài khoản: dãy 6–19 số (cho phép chấm, cách giữa các số). Hai số khác nhau thì không chọn.
  const numbers = new Set<string>();
  lines = lines.map((l) => l.replace(/\d(?:[ .]?\d){5,18}/g, (n) => { numbers.add(n.replace(/\D/g, '')); return ' \n '; })).flatMap((l) => l.split('\n'));
  if (numbers.size === 1) [out.account] = numbers;

  const nearBank = new Set<string>(); // phần còn lại của dòng có tên ngân hàng, thường là địa danh chi nhánh
  lines = lines.flatMap((l) => l.split('\n')).flatMap((l) => {
    let line = l;
    const branch = find(line, 'chi nhanh|cn(?= )');
    if (branch && !/phat hanh/.test(plain(line.slice(branch.end)))) {
      // Sau chi nhánh có thể còn ghi tên chủ TK trên cùng dòng.
      const rest = line.slice(branch.end);
      const next = find(rest, HOLDER);
      out.branch ||= trim(next ? rest.slice(0, next.at) : rest);
      line = `${line.slice(0, branch.at)} \n ${next ? rest.slice(next.at) : ''}`;
    }
    for (const [name, pattern] of BANKS) {
      const at = find(line, pattern);
      if (!at) continue;
      // Bỏ cả chữ "bank" đứng sau (vd "Vietinbank bank").
      out.bank ||= name;
      line = cut(line, at.at, at.end);
      for (const part of line.split('\n').slice(1)) nearBank.add(part);
      break;
    }
    return line.split('\n');
  });

  const clean = (l: string) => {
    let line = l;
    for (let hit = find(line, LABELS); hit; hit = find(line, LABELS)) line = `${line.slice(0, hit.at)} ${line.slice(hit.end)}`;
    return trim(line);
  };
  const isName = (s: string) => /^\p{L}+(?: \p{L}+){1,5}$/u.test(s);

  for (const l of lines) {
    const label = find(l, HOLDER);
    if (!label) continue;
    const value = clean(l.slice(label.end));
    if (isName(value)) { out.holder = value; break; }
  }
  if (!out.holder) {
    const names = (list: string[]) => list.map(clean).filter(isName);
    const apart = names(lines.filter((l) => !nearBank.has(l)));
    const found = apart.length ? apart : names(lines);
    if (found.length === 1) [out.holder] = found;
  }
  return out;
}

interface Source { bank_info?: string | null; bank_account?: string | null; bank_holder?: string | null; bank_branch?: string | null }

/** Đã nhập tách ở form thanh toán thì dùng đúng như vậy; không thì tách từ ô chữ tự do. */
export function bankOf(k: Source): Bank {
  if (k.bank_holder || k.bank_branch) return { account: k.bank_account || '', holder: k.bank_holder || '', bank: k.bank_branch || '', branch: '' };
  return parseBank(k.bank_info || k.bank_account);
}

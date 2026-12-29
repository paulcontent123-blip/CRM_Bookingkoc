/** Ghép tên file ảnh CCCD với KOC: theo số CCCD, SĐT, @tài khoản hoặc họ tên. */
export interface MatchKoc { id: string; name: string; phone?: string | null; links: (string | null | undefined)[]; legalName?: string | null; idNumber?: string | null }

const plain = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/gi, 'd').toLowerCase().trim();
const words = (s: string) => plain(s).replace(/[^a-z0-9]+/g, ' ').trim();
const digits = (s?: string | null) => (s || '').replace(/\D/g, '');
const phoneKey = (s?: string | null) => digits(s).replace(/^84(?=\d{9}$)/, '0');
const handle = (link?: string | null) => link?.match(/(?:tiktok\.com\/@|threads\.(?:net|com)\/@|instagram\.com\/)([^/?#]+)/i)?.[1].toLowerCase();
// Đuôi chỉ mặt trước / sau, số thứ tự: "lan anh_truoc", "0901234567 (2)".
const SIDE = /[\s_.\-]*(\((\d)\)|mat truoc|mat sau|truoc|sau|front|back|cccd|mt|ms|[12])$/;

export function buildMatcher(kocs: MatchKoc[]) {
  const index = [new Map<string, Set<string>>(), new Map(), new Map(), new Map()] as Map<string, Set<string>>[];
  const [numbers, legal, handles, names] = index;
  const put = (m: Map<string, Set<string>>, key: string | undefined, id: string) => { if (key) m.set(key, (m.get(key) ?? new Set()).add(id)); };
  for (const k of kocs) {
    if (digits(k.idNumber).length >= 9) put(numbers, digits(k.idNumber), k.id);
    if (phoneKey(k.phone).length >= 9) put(numbers, phoneKey(k.phone), k.id);
    put(legal, words(k.legalName || ''), k.id);
    for (const l of k.links) put(handles, handle(l), k.id);
    put(names, words(k.name), k.id);
  }

  /** Trả về id các KOC khớp; đúng 1 phần tử là khớp chắc chắn. */
  return (fileName: string): string[] => {
    let base = plain(fileName.replace(/\.[^.]+$/, ''));
    for (const n of base.match(/\d{9,12}/g) || []) {
      const found = numbers.get(n) ?? numbers.get(phoneKey(n));
      if (found) return [...found];
    }
    // Thử nguyên tên trước, vì tài khoản có thể kết thúc bằng số.
    for (;;) {
      const found = legal.get(words(base)) ?? handles.get(base.replace(/^@/, '')) ?? names.get(words(base));
      if (found) return [...found];
      const next = base.replace(SIDE, '').trim();
      if (next === base || !next) return [];
      base = next;
    }
  };
}

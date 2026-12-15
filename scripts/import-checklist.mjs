// Nhập KOC từ sheet "Updated List". Chạy thử (không ghi):
//   node --env-file=.env scripts/import-checklist.mjs <file.json>          (thêm --apply để ghi)
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { createClient } from '@supabase/supabase-js';

const apply = process.argv.includes('--apply');
const db = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY, { auth: { persistSession: false } });
const normLink = (l) => {
  if (!l || /placeholder/i.test(l)) return '';
  const fb = l.match(/facebook\.com\/profile\.php\?(?:[^#]*&)?id=(\d+)/i);
  if (fb) return `facebook.com/profile.php?id=${fb[1]}`;
  const u = l.trim().toLowerCase().replace(/^https?:\/\//, '').replace(/^(www|vt|m)\./, '').split(/[?#]/)[0].replace(/\/+$/, '').replace(/^threads\.com\//, 'threads.net/');
  const m = u.match(/^(tiktok\.com\/@[^/]+)/);
  const out = m ? m[1] : u;
  return out.includes('/') ? out : '';
};
const num = (v) => {
  const m = String(v || '').trim().match(/^([\d.,]+)\s*(k|m|tr)?/i);
  if (!m) return null;
  const unit = m[2]?.toLowerCase();
  const n = unit ? parseFloat(m[1].replace(',', '.')) : parseInt(m[1].replace(/[.,]/g, ''), 10);
  return Number.isNaN(n) ? null : Math.round(n * (unit === 'k' ? 1e3 : unit ? 1e6 : 1));
};
const REGION = { 'tp hcm': 'HCM', 'tp.hcm': 'HCM', hcm: 'HCM', '3 tphcm': 'HCM', 'hà nội': 'HN', hn: 'HN', 'đà nẵng': 'ĐN', 'đn': 'ĐN', 'long an': 'Long An', quangngai: 'Quảng Ngãi', 'thai nguyen': 'Thái Nguyên', 'tổng hợp': null };

const src = JSON.parse(readFileSync(process.argv[2], 'utf8')); // [{tên cột: giá trị}]
const rows = src.map((r) => {
  const platform = r.Platform.toLowerCase();
  const link = r['Profile Link'].trim();
  const followers = num(r.Followers);
  const cast = num(r['Cast / Booking Fee']);
  const loc = r['Location / Area'];
  return {
    name: r['KOL/KOC Name'],
    koc_type: 'influencer',
    status: 'active',
    platform_type: platform,
    platform_link: link,
    followers,
    cast_tt: cast,
    phone: r['Contact Phone'] || null,
    email: r['Contact Email'] || null,
    region: loc ? (loc.toLowerCase() in REGION ? REGION[loc.toLowerCase()] : loc) : null,
    notes: r['Social account'] ? `Mạng xã hội khác: ${r['Social account']}` : null,
    channels: [{ platform, link, followers, cast_tt: cast }],
  };
});

let existing = [], from = 0;
for (;;) { const { data, error } = await db.from('koc').select('*').order('id').range(from, from + 999); if (error) throw error; existing = existing.concat(data); if (data.length < 1000) break; from += 1000; }
const byLink = new Map();
for (const k of existing) for (const l of [k.platform_link, ...(k.channels || []).map((c) => c.link)]) if (normLink(l)) byLink.set(normLink(l), k);
const byName = new Set(existing.map((k) => k.name.trim().toLowerCase()));

const fresh = rows.filter((r) => !byLink.has(normLink(r.platform_link)));
const dup = rows.filter((r) => byLink.has(normLink(r.platform_link))).map((r) => ({ r, k: byLink.get(normLink(r.platform_link)) }));
const EMPTY = ['followers', 'cast_tt', 'phone', 'email', 'region'];
const diff = (f) => dup.filter(({ r, k }) => r[f] && k[f] && String(r[f]) !== String(k[f])).length;
const gain = (f) => dup.filter(({ r, k }) => r[f] && !k[f]).length;

console.log('file:', rows.length, '| mới:', fresh.length, '| đã có (trùng link):', dup.length, '| mới nhưng trùng tên:', fresh.filter((r) => byName.has(r.name.trim().toLowerCase())).length);
console.log('trùng link - ô trống có thể điền:', Object.fromEntries(EMPTY.map((f) => [f, gain(f)])));
console.log('trùng link - giá trị khác nhau:', Object.fromEntries(EMPTY.map((f) => [f, diff(f)])));
console.log('link không phải http:', rows.filter((r) => !/^https?:\/\//i.test(r.platform_link)).map((r) => r.platform_link).slice(0, 5));
console.log('link khác nền tảng ghi trong file:', rows.filter((r) => !r.platform_link.toLowerCase().includes(r.platform_type + '.')).map((r) => [r.platform_type, r.platform_link]).slice(0, 8));
console.log('followers không đọc được:', src.filter((r) => r.Followers && num(r.Followers) === null).map((r) => r.Followers).slice(0, 8));
console.log('cast:', [...new Set(src.map((r) => r['Cast / Booking Fee']).filter(Boolean))].map((v) => `${v}=${num(v)}`).join(' '));
console.log('khu vực:', [...new Set(src.map((r) => r['Location / Area']).filter(Boolean))]);
console.log('ví dụ khác nhau:', dup.filter(({ r, k }) => r.cast_tt && k.cast_tt && r.cast_tt !== k.cast_tt).slice(0, 4).map(({ r, k }) => [r.name, 'db ' + k.cast_tt, 'file ' + r.cast_tt]));

if (apply) {
  const dir = `data/backup-checklist-${new Date().toISOString().replace(/[:.]/g, '-')}`;
  mkdirSync(dir, { recursive: true });
  writeFileSync(`${dir}/koc-truoc-khi-sua.json`, JSON.stringify(dup.map((d) => d.k)));
  const added = [];
  for (let i = 0; i < fresh.length; i += 100) {
    const { data, error } = await db.from('koc').insert(fresh.slice(i, i + 100)).select('id');
    if (error) throw error;
    added.push(...data.map((x) => x.id));
    writeFileSync(`${dir}/id-da-them.json`, JSON.stringify(added));
  }
  let filled = 0;
  for (const { r, k } of dup) {
    // Điền ô trống; riêng followers lấy theo file (bản mới hơn).
    const patch = Object.fromEntries(EMPTY.filter((f) => r[f] && (!k[f] || (f === 'followers' && r[f] !== k[f]))).map((f) => [f, r[f]]));
    if ((patch.followers || patch.cast_tt) && k.channels?.length) {
      patch.channels = k.channels.map((c) => normLink(c.link) !== normLink(r.platform_link) ? c
        : { ...c, ...(patch.followers && { followers: patch.followers }), ...(patch.cast_tt && { cast_tt: patch.cast_tt }) });
    }
    if (!Object.keys(patch).length) continue;
    const { error } = await db.from('koc').update(patch).eq('id', k.id);
    if (error) throw error;
    filled++;
  }
  console.log('ĐÃ GHI: thêm', added.length, '| cập nhật', filled, 'KOC | sao lưu:', dir);
} else console.log('CHẠY THỬ, chưa ghi gì.');

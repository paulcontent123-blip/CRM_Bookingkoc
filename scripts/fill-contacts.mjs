// Bổ sung SĐT/email từ phones và contact trong data/koc.json. Chỉ điền ô đang trống.
//   node --env-file=.env scripts/fill-contacts.mjs [--apply]
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { createClient } from '@supabase/supabase-js';
const apply = process.argv.includes('--apply');
const db = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY, { auth: { persistSession: false } });
const src = JSON.parse(readFileSync('data/koc.json', 'utf8'));
let rows = [], from = 0;
for (;;) { const { data, error } = await db.from('koc').select('id,name,phone,email,platform_link').range(from, from + 999); if (error) throw error; rows = rows.concat(data); if (data.length < 1000) break; from += 1000; }
const byName = new Map();
for (const r of rows) byName.set(r.name, [...(byName.get(r.name) || []), r]);

const plans = [], skipped = [];
for (const k of src) {
  const phones = [k.phones].flat().filter(Boolean).map(String);
  const contact = k.contact ? String(k.contact).trim() : '';
  if (!phones.length && !contact) continue;
  const cands = byName.get(k.name || '(chưa có tên)') || [];
  const row = cands.length === 1 ? cands[0] : cands.find((c) => c.platform_link && c.platform_link === k.platform_link);
  if (!row) { skipped.push(k.name); continue; }
  const patch = {};
  const isEmail = /@/.test(contact);
  const phone = [...phones, !isEmail && contact].filter(Boolean).join(' / ');
  if (phone && !row.phone) patch.phone = phone;
  if (isEmail && !row.email) patch.email = contact;
  if (Object.keys(patch).length) plans.push({ row, patch });
}
console.log('sẽ cập nhật:', plans.length, '| bỏ qua (không khớp chắc chắn):', skipped.length, skipped);
console.log(plans.slice(0, 4).map((p) => [p.row.name, p.patch]));
if (apply) {
  const dir = `data/backup-contacts-${new Date().toISOString().replace(/[:.]/g, '-')}`;
  mkdirSync(dir, { recursive: true });
  writeFileSync(`${dir}/koc.json`, JSON.stringify(plans.map((p) => p.row)));
  for (const p of plans) { const { error } = await db.from('koc').update(p.patch).eq('id', p.row.id); if (error) throw error; }
  console.log('ĐÃ GHI. Sao lưu:', dir);
} else console.log('CHẠY THỬ, chưa ghi gì.');

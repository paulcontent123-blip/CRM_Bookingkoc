// Sao lưu toàn bộ bảng ra data/backup-<thời gian>/*.json (thư mục data không được commit).
// Chạy: npm run backup. Không gồm file hợp đồng/BBNT trong Storage.
import { createClient } from '@supabase/supabase-js';
import { mkdirSync, writeFileSync } from 'node:fs';

const db = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY, { auth: { persistSession: false } });

async function tables() {
  // Danh sách bảng lấy từ Supabase, để bảng mới cũng được sao lưu.
  const res = await fetch(`${process.env.SUPABASE_URL}/rest/v1/`, { headers: { apikey: process.env.SUPABASE_SERVICE_ROLE_KEY, authorization: `Bearer ${process.env.SUPABASE_SERVICE_ROLE_KEY}` } });
  if (!res.ok) throw new Error('Không lấy được danh sách bảng: ' + res.status);
  return Object.keys((await res.json()).definitions || {}).filter((t) => t !== 'koc_ratings');
}

const dir = `data/backup-${new Date().toISOString().replace(/[:.]/g, '-')}`;
mkdirSync(dir, { recursive: true });
for (const t of await tables()) {
  const rows = [];
  for (let from = 0; ; from += 1000) {
    let q = db.from(t).select('*').range(from, from + 999);
    q = q.order('id');
    let { data, error } = await q;
    if (error?.code === '42703') ({ data, error } = await db.from(t).select('*').range(from, from + 999)); // bảng không có cột id
    if (error) throw new Error(`${t}: ${error.message}`);
    rows.push(...data);
    if (data.length < 1000) break;
  }
  writeFileSync(`${dir}/${t}.json`, JSON.stringify(rows));
  console.log(`${t}: ${rows.length}`);
}
console.log('Đã sao lưu vào ' + dir);

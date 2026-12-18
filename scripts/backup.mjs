// Sao lưu toàn bộ bảng ra data/backup-<thời gian>/*.json (thư mục data không được commit).
// Chạy: npm run backup. Không gồm file hợp đồng/BBNT trong Storage.
import { createClient } from '@supabase/supabase-js';
import { mkdirSync, writeFileSync } from 'node:fs';

const url = process.env.SUPABASE_URL;
const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
const stamp = new Date().toISOString().replace(/[:.]/g, '-');

async function backup(schema, dir) {
  const db = createClient(url, key, { auth: { persistSession: false }, db: { schema } });
  // Danh sách bảng lấy từ Supabase, để bảng mới cũng được sao lưu.
  const res = await fetch(`${url}/rest/v1/`, { headers: { apikey: key, authorization: `Bearer ${key}`, 'accept-profile': schema } });
  if (!res.ok) {
    if (schema === 'global') return console.log('Bỏ qua dữ liệu Global (schema chưa được bật).');
    throw new Error('Không lấy được danh sách bảng: ' + res.status);
  }
  mkdirSync(dir, { recursive: true });
  for (const t of Object.keys((await res.json()).definitions || {}).filter((t) => t !== 'koc_ratings')) {
    const rows = [];
    for (let from = 0; ; from += 1000) {
      let { data, error } = await db.from(t).select('*').order('id').range(from, from + 999);
      if (error?.code === '42703') ({ data, error } = await db.from(t).select('*').range(from, from + 999)); // bảng không có cột id
      if (error) throw new Error(`${t}: ${error.message}`);
      rows.push(...data);
      if (data.length < 1000) break;
    }
    writeFileSync(`${dir}/${t}.json`, JSON.stringify(rows));
    console.log(`${schema}.${t}: ${rows.length}`);
  }
}

await backup('public', `data/backup-${stamp}`);
await backup('global', `data/backup-${stamp}/global`);
console.log('Đã sao lưu vào data/backup-' + stamp);

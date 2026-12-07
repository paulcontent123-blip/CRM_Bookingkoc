// Chạy các file trong supabase/migrations.  npm run db:migrate
// Thêm --check để chỉ xem database, không thay đổi gì.
import { readdirSync, readFileSync } from 'node:fs';
import pg from 'pg';

const url = process.env.SUPABASE_DB_URL;
if (!url) throw new Error('Thiếu SUPABASE_DB_URL trong .env');

const client = new pg.Client({ connectionString: url, ssl: { rejectUnauthorized: false } });
await client.connect();

const listTables = async () =>
  (await client.query(`select c.relname as name, c.relrowsecurity as rls,
      (select count(*)::int from information_schema.columns i where i.table_schema = 'public' and i.table_name = c.relname) as cols
    from pg_class c join pg_namespace n on n.oid = c.relnamespace
    where n.nspname = 'public' and c.relkind = 'r' order by 1`)).rows;

try {
  console.log('Bảng hiện có:', JSON.stringify(await listTables()));
  if (!process.argv.includes('--check')) {
    for (const file of readdirSync('supabase/migrations').filter((f) => f.endsWith('.sql')).sort()) {
      await client.query('begin');
      await client.query(readFileSync(`supabase/migrations/${file}`, 'utf8'));
      await client.query('commit');
      console.log('Đã chạy', file);
    }
    console.log('Bảng sau migration:', JSON.stringify(await listTables()));
  }
} catch (e) {
  await client.query('rollback').catch(() => {});
  throw e;
} finally {
  await client.end();
}

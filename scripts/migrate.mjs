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

/** Schema "global": cùng cấu trúc với public, dữ liệu riêng, tài khoản đăng nhập dùng chung public.users. */
async function buildGlobal() {
  await client.query('begin');
  await client.query('create schema if not exists global');
  await client.query('set local search_path to global, public, extensions');
  for (const file of readdirSync('supabase/migrations').filter((f) => f.endsWith('.sql')).sort()) {
    await client.query(readFileSync(`supabase/migrations/${file}`, 'utf8'));
  }
  // Khóa ngoại tới tài khoản phải trỏ về public.users.
  await client.query('set local search_path to pg_catalog');
  const fks = (await client.query(`select conrelid::regclass::text as tbl, conname, pg_get_constraintdef(oid) as def
    from pg_constraint where contype = 'f' and confrelid = 'global.users'::regclass`)).rows;
  for (const f of fks) {
    await client.query(`alter table ${f.tbl} drop constraint "${f.conname}"`);
    await client.query(`alter table ${f.tbl} add constraint "${f.conname}" ${f.def.replace('global.users', 'public.users')}`);
  }
  // Hàm trong global chỉ nhìn dữ liệu global.
  const fns = (await client.query(`select p.oid::regprocedure::text as f from pg_proc p join pg_namespace n on n.oid = p.pronamespace where n.nspname = 'global'`)).rows;
  for (const { f } of fns) await client.query(`alter function ${f} set search_path = global, public, extensions`);
  // Quyền của service_role giống hệt bảng tương ứng ở public; anon không có quyền.
  await client.query('grant usage on schema global to service_role');
  await client.query('grant usage, select on all sequences in schema global to service_role');
  const tables = (await client.query(`select c.relname as t from pg_class c join pg_namespace n on n.oid = c.relnamespace where n.nspname = 'global' and c.relkind in ('r','v')`)).rows;
  for (const { t } of tables) {
    for (const p of ['select', 'insert', 'update', 'delete']) {
      const has = (await client.query('select has_table_privilege(\'service_role\', $1, $2) as ok', [`public."${t}"`, p])).rows[0].ok;
      await client.query(has ? `grant ${p} on global."${t}" to service_role` : `revoke ${p} on global."${t}" from service_role`);
    }
  }
  await client.query('commit');
  const check = (await client.query(`select count(*)::int as tables, count(*) filter (where not c.relrowsecurity)::int as no_rls
    from pg_class c join pg_namespace n on n.oid = c.relnamespace where n.nspname = 'global' and c.relkind = 'r'`)).rows[0];
  console.log('Schema global:', JSON.stringify({ ...check, fkToUsers: fks.length, functions: fns.length }));
}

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
    await buildGlobal();
  }
} catch (e) {
  await client.query('rollback').catch(() => {});
  throw e;
} finally {
  await client.end();
}

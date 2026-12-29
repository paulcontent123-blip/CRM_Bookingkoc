-- Bài viết lấy từ website công ty (bookingkoc.com.vn), lưu lại để xem trong CRM và gắn vào trang KOC.
create table if not exists articles (
  id           uuid primary key default gen_random_uuid(),
  wp_id        bigint not null unique,
  title        text not null,
  link         text not null,
  excerpt      text,
  content_html text,
  cover_url    text,
  published_at timestamptz,
  koc_keys     text[] not null default '{}',  -- link kênh được nhắc trong bài, đã chuẩn hoá
  synced_at    timestamptz not null default now()
);
create index if not exists articles_koc_keys_idx on articles using gin (koc_keys);
alter table articles enable row level security;
grant select, insert, update, delete on table articles to service_role;

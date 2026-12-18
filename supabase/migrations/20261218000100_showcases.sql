-- Bài showcase công khai. Lưu bản chụp riêng: trang công khai chỉ đọc bảng này,
-- không chạm vào KOC (không lộ cast, SĐT, tài khoản ngân hàng).
create table if not exists showcases (
  id           uuid primary key default gen_random_uuid(),
  campaign_id  uuid unique references campaigns(id) on delete set null,
  slug         text not null unique,
  title        text not null,
  brand        text,
  summary      text,
  cover_url    text,
  items        jsonb not null default '[]',
  published    boolean not null default false,
  published_at timestamptz,
  created_at   timestamptz not null default now()
);
alter table showcases enable row level security;
grant select, insert, update, delete on table showcases to service_role;

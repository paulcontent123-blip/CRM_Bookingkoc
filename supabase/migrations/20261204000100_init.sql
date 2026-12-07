-- BookingKOC CRM: schema khởi tạo (mở rộng từ schema trong file HTML gốc).
-- Mọi truy cập đi qua API Next.js bằng service role key; bật RLS và KHÔNG tạo policy
-- để anon key không đọc được dữ liệu.
create extension if not exists pgcrypto;

create table if not exists users (
  id            uuid primary key default gen_random_uuid(),
  email         text not null unique,
  name          text not null,
  password_hash text not null,
  role          text not null default 'db_camp' check (role in ('tong','db_camp')),
  active        boolean not null default true,
  created_at    timestamptz not null default now()
);

create table if not exists koc (
  id              uuid primary key default gen_random_uuid(),
  name            text not null,
  koc_type        text not null default 'influencer',
  status          text not null default 'active',
  channels        jsonb not null default '[]',
  platform_link   text,
  platform_type   text default 'tiktok',
  followers       bigint,
  cast_tt         bigint,
  cast_hd         bigint,
  category        text,
  region          text,
  tinh_thanh      text,
  flight_schedule text,
  campaign_name   text,
  affiliate_terms text,
  tags            text[] not null default '{}',
  past_brands     text[] not null default '{}',
  source_sheets   text[] not null default '{}',
  total_campaigns int not null default 0,
  phone           text,
  email           text,
  bank_info       text,
  bank_account    text,
  bank_holder     text,
  bank_branch     text,
  tax_id          text,
  avatar_id       text,
  notes           text,
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now()
);
create index if not exists koc_name_idx on koc (name);
create index if not exists koc_link_idx on koc (platform_link);
create index if not exists koc_type_status_idx on koc (koc_type, status);

create table if not exists brands (
  id            uuid primary key default gen_random_uuid(),
  name          text not null unique,
  industry      text,
  contact_name  text,
  contact_email text,
  notes         text,
  created_at    timestamptz not null default now()
);

create table if not exists campaigns (
  id            uuid primary key default gen_random_uuid(),
  name          text not null,
  brand_name    text,
  status        text not null default 'planning',
  total_budget  bigint,
  koc_count     int not null default 0,
  start_date    date,
  end_date      date,
  notes         text,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);

create table if not exists campaign_koc (
  id            uuid primary key default gen_random_uuid(),
  campaign_id   uuid not null references campaigns(id) on delete cascade,
  koc_id        uuid not null references koc(id) on delete cascade,
  cast_amount   bigint,
  status        text not null default 'pending',
  notes         text,
  created_at    timestamptz not null default now(),
  unique (campaign_id, koc_id)
);

-- Hợp đồng, BBNT, template (file nằm trên Cloudinary)
create table if not exists documents (
  id            uuid primary key default gen_random_uuid(),
  kind          text not null check (kind in ('contract','bbnt','template')),
  name          text not null,
  file_id       text,
  campaign_id   uuid references campaigns(id) on delete set null,
  koc_id        uuid references koc(id) on delete set null,
  amount        bigint,
  created_at    timestamptz not null default now()
);

alter table users        enable row level security;
alter table koc          enable row level security;
alter table brands       enable row level security;
alter table campaigns    enable row level security;
alter table campaign_koc enable row level security;
alter table documents    enable row level security;

create or replace function set_updated_at() returns trigger language plpgsql as $$
begin new.updated_at = now(); return new; end; $$;
create or replace trigger koc_updated_at before update on koc for each row execute function set_updated_at();
create or replace trigger campaigns_updated_at before update on campaigns for each row execute function set_updated_at();

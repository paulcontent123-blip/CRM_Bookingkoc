-- BookingKOC CRM v4 — Supabase Schema
-- Run once in Supabase SQL Editor

-- Enable UUID extension
create extension if not exists "uuid-ossp";

-- ─── KOC table ───────────────────────────────────────────────────
create table if not exists koc (
  id            uuid primary key default uuid_generate_v4(),
  name          text not null,
  platform_link text unique,
  platform_type text default 'tiktok',
  koc_type      text default 'standard',  -- standard/booking/seeding/foreign/freecast/historical
  followers     bigint,
  cast_tt       bigint,
  cast_hd       bigint,
  region        text,
  tinh_thanh    text,          -- seeding: tỉnh/thành phố
  flight_schedule text,        -- foreign: lịch bay
  campaign_name text,          -- historical: tên campaign BBNT
  affiliate_terms text,        -- freecast: điều khoản hoa hồng
  category      text,
  bank_info     text,          -- STK ngân hàng (KHÔNG lưu CCCD)
  phone         text,
  email         text,
  status        text default 'active',  -- active/pending/data_only/blacklisted
  source_sheets text[],
  total_campaigns int default 0,
  notes         text,
  price_tiktok_video bigint,
  price_ig_story bigint,
  price_ig_post bigint,
  price_youtube  bigint,
  price_facebook bigint,
  created_at    timestamptz default now(),
  updated_at    timestamptz default now()
);

-- ─── Brands table ───────────────────────────────────────────────
create table if not exists brands (
  id            uuid primary key default uuid_generate_v4(),
  name          text not null unique,
  industry      text,
  contact_name  text,
  contact_email text,
  notes         text,
  created_at    timestamptz default now()
);

-- ─── Campaigns table ─────────────────────────────────────────────
create table if not exists campaigns (
  id            uuid primary key default uuid_generate_v4(),
  name          text not null,
  brand_name    text,
  status        text default 'planning',  -- planning/active/completed/cancelled
  total_budget  bigint,
  koc_count     int default 0,
  start_date    date,
  end_date      date,
  notes         text,
  created_at    timestamptz default now()
);

-- ─── Campaign × KOC join table ────────────────────────────────────
create table if not exists campaign_koc (
  id            uuid primary key default uuid_generate_v4(),
  campaign_id   uuid references campaigns(id) on delete cascade,
  koc_id        uuid references koc(id) on delete cascade,
  cast_amount   bigint,
  status        text default 'pending',  -- pending/confirmed/done/cancelled
  notes         text,
  created_at    timestamptz default now(),
  unique(campaign_id, koc_id)
);

-- ─── Row Level Security ─────────────────────────────────────────
alter table koc enable row level security;
alter table campaigns enable row level security;
alter table campaign_koc enable row level security;
alter table brands enable row level security;

-- Policy: authenticated users can read/write all
create policy "Authenticated users full access" on koc
  for all using (auth.role() = 'authenticated');
create policy "Authenticated users full access" on campaigns
  for all using (auth.role() = 'authenticated');
create policy "Authenticated users full access" on campaign_koc
  for all using (auth.role() = 'authenticated');
create policy "Authenticated users full access" on brands
  for all using (auth.role() = 'authenticated');

-- ─── Trigger: update updated_at ──────────────────────────────────
create or replace function update_updated_at()
returns trigger as $$ begin new.updated_at = now(); return new; end; $$ language plpgsql;
create trigger koc_updated_at before update on koc
  for each row execute function update_updated_at();

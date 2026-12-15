-- Booking Model: danh sách model, tách riêng khỏi Database KOC.
create table if not exists models (
  id          uuid primary key default gen_random_uuid(),
  name        text not null,
  status      text not null default 'pending',  -- pending | active | inactive | rejected
  photo_url   text,
  platform    text,
  channel_url text,
  followers   bigint,
  engagement  text,
  niche       text,
  currency    text not null default 'VND',      -- VND | USD
  rate_min    bigint,
  rate_max    bigint,
  phone       text,
  email       text,
  location    text,
  bio         text,
  notes       text,
  portfolio   text[] not null default '{}',
  created_at  timestamptz not null default now()
);
alter table models enable row level security;
grant select, insert, update, delete on table models to service_role;

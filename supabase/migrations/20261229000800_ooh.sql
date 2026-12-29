-- Quảng cáo ngoài trời (OOH): mỗi trang quảng cáo (poster, banner...) là một mục có giá và ảnh riêng.
create table if not exists ooh_ads (
  id            uuid primary key default gen_random_uuid(),
  name          text not null,
  format        text,   -- poster, banner, billboard, màn hình LED...
  address       text,
  city          text,
  link          text,   -- link bản đồ hoặc trang giới thiệu
  size          text,
  unit          text,   -- đơn vị tính: tháng, tuần, lần...
  list_price    bigint,
  cast_tt       bigint,
  cast_hd       bigint,
  reach         text,   -- lượt người qua lại dự kiến
  vendor        text,   -- đơn vị cho thuê
  contact_name  text,
  phone         text,
  email         text,
  discount      text,
  notes         text,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);
create table if not exists ooh_images (
  id           uuid primary key default gen_random_uuid(),
  ad_id        uuid not null references ooh_ads(id) on delete cascade,
  storage_path text not null unique,
  name         text not null,
  design       jsonb,  -- chỉ ảnh tự thiết kế: các lớp chữ, ảnh để mở lại sửa
  created_at   timestamptz not null default now()
);
create index if not exists ooh_images_ad_idx on ooh_images (ad_id);
alter table ooh_ads enable row level security;
alter table ooh_images enable row level security;
grant select, insert, update, delete on table ooh_ads, ooh_images to service_role;
create or replace trigger ooh_ads_updated_at before update on ooh_ads for each row execute function set_updated_at();

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('ads', 'ads', false, 10485760, array['image/png','image/jpeg','image/webp','image/gif'])
on conflict (id) do update set public = false, file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;

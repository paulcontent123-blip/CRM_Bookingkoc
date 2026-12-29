-- 1. Một KOC làm nhiều lần trong một campaign: đếm số video và số đợt.
--    work ghi theo từng đợt của từng sheet để đồng bộ lại không bị cộng hai lần.
alter table campaign_koc add column if not exists work jsonb not null default '{}';
alter table campaign_koc add column if not exists videos int not null default 1;
alter table campaign_koc add column if not exists rounds int not null default 1;

-- 2. Fanpage, Group: tự nhận theo link, chọn tay (channel_kind) thì được ưu tiên.
alter table koc add column if not exists channel_kind text check (channel_kind in ('person','page','group'));
alter table koc add column if not exists channel_type text generated always as (
  coalesce(channel_kind, case
    when platform_link ~* 'facebook\.com/(groups|share/g)/' then 'group'
    when platform_link ~* '(facebook|fb)\.com/' then 'page'
    else 'person'
  end)
) stored;
create index if not exists koc_channel_type_idx on koc (channel_type);

-- 3. Ảnh CCCD tải lên (nhiều ảnh cho mỗi KOC), kho riêng, chỉ admin xem qua API.
create table if not exists koc_identity_files (
  id           uuid primary key default gen_random_uuid(),
  koc_id       uuid not null references koc(id) on delete cascade,
  storage_path text not null unique,
  file_name    text not null,
  uploaded_by  uuid references users(id) on delete set null,
  created_at   timestamptz not null default now()
);
create index if not exists koc_identity_files_koc_idx on koc_identity_files (koc_id);
alter table koc_identity_files enable row level security;
grant select, insert, update, delete on table koc_identity_files to service_role;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('identity', 'identity', false, 10485760, array['image/png','image/jpeg','image/heic','image/heif','application/pdf'])
on conflict (id) do update set public = false, file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;

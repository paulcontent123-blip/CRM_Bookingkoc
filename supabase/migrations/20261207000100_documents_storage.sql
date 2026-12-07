-- Tài liệu (hợp đồng, BBNT, template): thêm thông tin file và bucket riêng tư.
alter table documents add column if not exists storage_path text;
alter table documents add column if not exists file_name    text;
alter table documents add column if not exists mime         text;
alter table documents add column if not exists size         bigint;
alter table documents add column if not exists notes        text;
alter table documents add column if not exists uploaded_by  uuid references users(id) on delete set null;
create unique index if not exists documents_storage_path_key on documents(storage_path);
create index if not exists documents_koc_idx on documents(koc_id);
create index if not exists documents_campaign_idx on documents(campaign_id);

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('documents', 'documents', false, 20971520, array[
  'application/pdf','application/msword',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'application/vnd.ms-excel',
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  'image/png','image/jpeg'])
on conflict (id) do update set public = false, file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;

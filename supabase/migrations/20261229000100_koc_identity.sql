-- Hồ sơ định danh KOC lấy từ sheet (CCCD, địa chỉ...). Để bảng riêng để danh sách, file export
-- và trang công khai không chạm tới; chỉ tài khoản admin được xem qua API.
create table if not exists koc_identity (
  koc_id         uuid primary key references koc(id) on delete cascade,
  legal_name     text,
  id_number      text,
  id_issue_date  text,   -- giữ nguyên cách ghi trên sheet
  id_issue_place text,
  address        text,
  id_photo_url   text,   -- link Drive; nếu không lấy được link thì là tên file/thư mục
  signature_url  text,
  updated_at     timestamptz not null default now()
);
alter table koc_identity enable row level security;
grant select, insert, update, delete on table koc_identity to service_role;

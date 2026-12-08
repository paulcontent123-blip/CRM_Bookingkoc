-- Sheet được lưu để kiểm tra hằng ngày (chỉ đề xuất, không tự ghi KOC).
create table if not exists saved_sheets (
  id           uuid primary key default gen_random_uuid(),
  url          text not null unique,
  label        text not null,
  last_checked timestamptz,
  last_result  jsonb,
  created_at   timestamptz not null default now()
);
alter table saved_sheets enable row level security;
grant select, insert, update, delete on table saved_sheets to service_role;

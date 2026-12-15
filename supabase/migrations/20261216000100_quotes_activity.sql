-- Theo dõi việc xin báo giá: NULL = chưa liên hệ, 'contacted' = đã liên hệ, 'declined' = từ chối / không phản hồi.
alter table koc add column if not exists quote_status text;
alter table koc add column if not exists quote_note text;

create table if not exists activity_log (
  id         bigint generated always as identity primary key,
  user_name  text not null,
  action     text not null,
  target     text,
  created_at timestamptz not null default now()
);
alter table activity_log enable row level security;
grant select, insert on table activity_log to service_role;

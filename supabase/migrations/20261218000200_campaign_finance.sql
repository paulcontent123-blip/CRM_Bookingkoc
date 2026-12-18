-- Doanh thu từ brand và chi phí khác của campaign. Bảng riêng để chỉ admin đọc được.
create table if not exists campaign_finance (
  campaign_id uuid primary key references campaigns(id) on delete cascade,
  revenue     bigint,
  expenses    jsonb not null default '[]'
);
alter table campaign_finance enable row level security;
grant select, insert, update, delete on table campaign_finance to service_role;

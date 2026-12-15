-- Job booking nội bộ: nhân viên đăng việc cần tìm KOC và gán KOC vào.
create table if not exists jobs (
  id          uuid primary key default gen_random_uuid(),
  title       text not null,
  campaign_id uuid references campaigns(id) on delete set null,
  description text,
  fee         bigint,
  slots       int,
  deadline    date,
  status      text not null default 'open',  -- open | done | cancelled
  created_at  timestamptz not null default now()
);
create table if not exists job_koc (
  job_id     uuid not null references jobs(id) on delete cascade,
  koc_id     uuid not null references koc(id) on delete cascade,
  status     text not null default 'invited', -- invited | accepted | declined | done
  created_at timestamptz not null default now(),
  primary key (job_id, koc_id)
);
alter table jobs enable row level security;
alter table job_koc enable row level security;
grant select, insert, update, delete on table jobs, job_koc to service_role;

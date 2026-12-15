-- Đánh giá KOC theo từng campaign và người phụ trách.
alter table campaign_koc add column if not exists rating smallint check (rating between 1 and 5);
alter table campaign_koc add column if not exists on_time boolean;
alter table campaign_koc add column if not exists review text;

create or replace view koc_ratings with (security_invoker = true) as
  select koc_id,
         round(avg(rating), 1)::float as avg,
         count(rating)::int as count,
         (count(*) filter (where on_time = false))::int as late
  from campaign_koc
  where rating is not null or on_time is not null
  group by koc_id;
grant select on koc_ratings to service_role;

alter table campaigns add column if not exists owner_id uuid references users(id) on delete set null;
alter table jobs add column if not exists owner_id uuid references users(id) on delete set null;
alter table koc add column if not exists owner_id uuid references users(id) on delete set null;

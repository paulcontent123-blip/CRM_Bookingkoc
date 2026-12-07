-- Đối soát "số campaign" của KOC: chỉ đếm campaign có trong hệ thống
-- (liên kết campaign_koc + campaign trùng tên với campaign_names/campaign_name của KOC).
create table if not exists koc_count_log (
  id        uuid primary key default gen_random_uuid(),
  koc_id    uuid,
  old_total int not null,
  new_total int not null,
  run_by    uuid references users(id) on delete set null,
  created_at timestamptz not null default now()
);
alter table koc_count_log enable row level security;
grant select, insert, update, delete on table koc_count_log to service_role;

drop function if exists reconcile_campaign_counts(boolean, uuid);
create or replace function reconcile_campaign_counts(p_apply boolean, p_user uuid, p_only uuid default null) returns jsonb
language plpgsql security invoker as $$
declare rows jsonb;
begin
  select coalesce(jsonb_agg(jsonb_build_object('id', t.id, 'name', t.name, 'old', t.old_total, 'new', t.new_total)), '[]') into rows
  from (
    with ids as (
      select koc_id, campaign_id from campaign_koc
      union
      select k.id, c.id from koc k
        join campaigns c on upper(c.name) = any (array(select upper(n) from unnest(k.campaign_names || array[coalesce(k.campaign_name, '')]) n))
    ), cnt as (select koc_id, count(*)::int n from ids group by koc_id)
    select k.id, k.name, k.total_campaigns as old_total, coalesce(cnt.n, 0) as new_total
    from koc k left join cnt on cnt.koc_id = k.id
    where k.total_campaigns <> coalesce(cnt.n, 0) and (p_only is null or k.id = p_only)
  ) t;

  if p_apply and jsonb_array_length(rows) > 0 then
    insert into koc_count_log (koc_id, old_total, new_total, run_by)
    select (e->>'id')::uuid, (e->>'old')::int, (e->>'new')::int, p_user from jsonb_array_elements(rows) e;
    update koc set total_campaigns = (e->>'new')::int from jsonb_array_elements(rows) e where koc.id = (e->>'id')::uuid;
  end if;

  return jsonb_build_object(
    'applied', p_apply,
    'changed', jsonb_array_length(rows),
    'up', (select count(*) from jsonb_array_elements(rows) e where (e->>'new')::int > (e->>'old')::int),
    'down', (select count(*) from jsonb_array_elements(rows) e where (e->>'new')::int < (e->>'old')::int),
    'rows', (select coalesce(jsonb_agg(e), '[]') from (select e from jsonb_array_elements(rows) e order by abs((e->>'new')::int - (e->>'old')::int) desc, e->>'name' limit 500) s)
  );
end $$;

revoke all on function reconcile_campaign_counts(boolean, uuid, uuid) from public, anon, authenticated;
grant execute on function reconcile_campaign_counts(boolean, uuid, uuid) to service_role;

-- Hàm cũ ghi đè số campaign bằng số sheet nguồn (sai logic) nên bỏ hẳn.
drop function if exists sync_project_counts();

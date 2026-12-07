alter table koc add column if not exists campaign_names text[] not null default '{}';
alter table koc add column if not exists platforms text[] not null default '{}';

-- platforms phục vụ lọc: lấy từ channels, nếu không có thì từ platform_type
create or replace function set_koc_platforms() returns trigger language plpgsql as $$
begin
  new.platforms = coalesce((select array_agg(distinct c->>'platform') from jsonb_array_elements(new.channels) c), '{}');
  if cardinality(new.platforms) = 0 and new.platform_type is not null then new.platforms = array[new.platform_type]; end if;
  return new;
end; $$;
create or replace trigger koc_set_platforms before insert or update on koc for each row execute function set_koc_platforms();

create or replace function crm_stats() returns json language sql stable as $$
  select json_build_object(
    'total', (select count(*) from koc),
    'active', (select count(*) from koc where status = 'active'),
    'blacklisted', (select count(*) from koc where status = 'blacklisted'),
    'withBank', (select count(*) from koc where coalesce(bank_info, '') <> ''),
    'modelShooting', (select count(*) from koc where 'Model Shooting' = any(tags)),
    'standardFollowers', (select coalesce(sum(followers), 0) from koc where koc_type = 'standard'),
    'byType', (select coalesce(json_object_agg(t, n), '{}') from (select koc_type t, count(*) n from koc group by 1) a),
    'byRegion', (select coalesce(json_object_agg(r, n), '{}') from (select coalesce(nullif(region, ''), 'Khác') r, count(*) n from koc group by 1) b)
  );
$$;

create or replace function sync_project_counts() returns int language plpgsql as $$
declare n int;
begin
  update koc set total_campaigns = cardinality(source_sheets) where total_campaigns = 0 and cardinality(source_sheets) > 0;
  get diagnostics n = row_count;
  return n;
end; $$;

revoke execute on function crm_stats(), sync_project_counts() from public, anon, authenticated;
grant execute on function crm_stats(), sync_project_counts() to service_role;

-- 1. Giấy uỷ quyền (cột GUQ trên sheet).
alter table koc_identity add column if not exists authorization_url text;

-- 2. Campaign chỉ là list / báo phí: vẫn giữ trong lịch sử nhưng không tính vào số campaign của KOC.
alter table campaigns add column if not exists is_list boolean not null default false;

create or replace function sync_campaign_koc() returns trigger language plpgsql as $$
declare
  cid uuid := case when tg_op = 'DELETE' then old.campaign_id else new.campaign_id end;
  kid uuid := case when tg_op = 'DELETE' then old.koc_id else new.koc_id end;
  cname text;
  listed boolean;
  step int;
begin
  update campaigns set koc_count = (select count(*) from campaign_koc where campaign_id = cid) where id = cid;
  select name, case when is_list then 0 else 1 end into cname, step from campaigns where id = cid;
  if cname is null then return null; end if;
  select exists (select 1 from unnest(campaign_names || array[coalesce(campaign_name, '')]) n where upper(n) = upper(cname))
    into listed from koc where id = kid;
  if tg_op = 'INSERT' and listed is false then
    update koc set campaign_names = array_append(campaign_names, cname), total_campaigns = total_campaigns + step where id = kid;
  elsif tg_op = 'DELETE' and listed then
    update koc set
      campaign_names = array(select n from unnest(campaign_names) n where upper(n) <> upper(cname)),
      campaign_name = case when upper(campaign_name) = upper(cname) then null else campaign_name end,
      total_campaigns = greatest(total_campaigns - step, 0)
    where id = kid;
  end if;
  return null;
end; $$;

-- Đánh dấu hoặc bỏ đánh dấu thì đếm lại cho các KOC trong campaign đó.
create or replace function recount_on_list_change() returns trigger language plpgsql as $$
begin
  update koc k set total_campaigns = (
    select count(*) from campaigns c
    where not c.is_list and (
      exists (select 1 from campaign_koc l where l.campaign_id = c.id and l.koc_id = k.id)
      or upper(c.name) = any (array(select upper(n) from unnest(k.campaign_names || array[coalesce(k.campaign_name, '')]) n))
    )
  )
  where k.id in (select koc_id from campaign_koc where campaign_id = new.id);
  return null;
end; $$;
create or replace trigger campaigns_list_recount after update of is_list on campaigns
  for each row when (old.is_list is distinct from new.is_list) execute function recount_on_list_change();

-- Đối soát cũng bỏ qua list.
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
    ), cnt as (
      select ids.koc_id, count(*)::int n from ids join campaigns c on c.id = ids.campaign_id where not c.is_list group by ids.koc_id
    )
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

-- 3. Cho phép tải ảnh iPhone (HEIC).
update storage.buckets set allowed_mime_types = array(select distinct unnest(allowed_mime_types || array['image/heic','image/heif']))
where id = 'documents';

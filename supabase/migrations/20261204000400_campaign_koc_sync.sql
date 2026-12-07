-- koc_count của campaign luôn bằng số dòng liên kết; lịch sử campaign của KOC đi theo liên kết.
create or replace function sync_campaign_koc() returns trigger language plpgsql as $$
declare
  cid uuid := case when tg_op = 'DELETE' then old.campaign_id else new.campaign_id end;
  kid uuid := case when tg_op = 'DELETE' then old.koc_id else new.koc_id end;
  cname text;
  listed boolean;
begin
  update campaigns set koc_count = (select count(*) from campaign_koc where campaign_id = cid) where id = cid;
  select name into cname from campaigns where id = cid;
  if cname is null then return null; end if;
  select exists (select 1 from unnest(campaign_names || array[coalesce(campaign_name, '')]) n where upper(n) = upper(cname))
    into listed from koc where id = kid;
  if tg_op = 'INSERT' and listed is false then
    update koc set campaign_names = array_append(campaign_names, cname), total_campaigns = total_campaigns + 1 where id = kid;
  elsif tg_op = 'DELETE' and listed then
    update koc set
      campaign_names = array(select n from unnest(campaign_names) n where upper(n) <> upper(cname)),
      campaign_name = case when upper(campaign_name) = upper(cname) then null else campaign_name end,
      total_campaigns = greatest(total_campaigns - 1, 0)
    where id = kid;
  end if;
  return null;
end; $$;
create or replace trigger campaign_koc_sync after insert or delete on campaign_koc for each row execute function sync_campaign_koc();

-- Đổi tên campaign thì cập nhật tên trong lịch sử của các KOC đã gán.
create or replace function rename_campaign() returns trigger language plpgsql as $$
begin
  update koc set
    campaign_names = array(select case when upper(n) = upper(old.name) then new.name else n end from unnest(campaign_names) n),
    campaign_name = case when upper(campaign_name) = upper(old.name) then new.name else campaign_name end
  where id in (select koc_id from campaign_koc where campaign_id = new.id);
  return null;
end; $$;
create or replace trigger campaigns_rename after update of name on campaigns
  for each row when (old.name is distinct from new.name) execute function rename_campaign();

-- Tính lại cho dữ liệu đã import
update campaigns c set koc_count = x.n
from (select c2.id, count(l.id)::int n from campaigns c2 left join campaign_koc l on l.campaign_id = c2.id group by c2.id) x
where c.id = x.id and c.koc_count is distinct from x.n;

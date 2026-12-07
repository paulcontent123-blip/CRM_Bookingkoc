-- Gộp KOC trùng: nhật ký (để khôi phục), danh sách "không phải trùng" và hàm gộp nguyên tử.
create table if not exists koc_merge_log (
  id         uuid primary key default gen_random_uuid(),
  kept_id    uuid,
  removed    jsonb not null,
  links      jsonb not null default '[]',
  merged_by  uuid references users(id) on delete set null,
  created_at timestamptz not null default now()
);
create table if not exists koc_dup_ignored (
  key        text primary key,
  created_by uuid references users(id) on delete set null,
  created_at timestamptz not null default now()
);
alter table koc_merge_log enable row level security;
alter table koc_dup_ignored enable row level security;
grant select, insert, update, delete on table koc_merge_log, koc_dup_ignored to service_role;

create or replace function merge_koc(p_keep uuid, p_remove uuid, p_patch jsonb, p_user uuid) returns void
language plpgsql security invoker as $$
declare
  k koc; r koc; names text[];
begin
  if p_keep = p_remove then raise exception 'Không thể gộp một KOC với chính nó'; end if;
  select * into k from koc where id = p_keep for update;
  select * into r from koc where id = p_remove for update;
  if k.id is null or r.id is null then raise exception 'Không tìm thấy KOC'; end if;

  insert into koc_merge_log (kept_id, removed, links, merged_by)
  values (p_keep, to_jsonb(r), coalesce((select jsonb_agg(to_jsonb(c)) from campaign_koc c where c.koc_id = p_remove), '[]'), p_user);

  insert into campaign_koc (campaign_id, koc_id, cast_amount, status, notes)
  select campaign_id, p_keep, cast_amount, status, notes from campaign_koc where koc_id = p_remove
  on conflict do nothing;

  select coalesce(array_agg(n), '{}') into names
  from (select distinct on (upper(n)) n from unnest(k.campaign_names || r.campaign_names) n) s;

  delete from koc where id = p_remove;

  update koc set
    status = coalesce(p_patch->>'status', status),
    channels = coalesce(p_patch->'channels', channels),
    platform_link = coalesce(p_patch->>'platform_link', platform_link),
    platform_type = coalesce(p_patch->>'platform_type', platform_type),
    followers = coalesce((p_patch->>'followers')::bigint, followers),
    cast_tt = coalesce((p_patch->>'cast_tt')::bigint, cast_tt),
    cast_hd = coalesce((p_patch->>'cast_hd')::bigint, cast_hd),
    category = coalesce(p_patch->>'category', category),
    region = coalesce(p_patch->>'region', region),
    tinh_thanh = coalesce(p_patch->>'tinh_thanh', tinh_thanh),
    flight_schedule = coalesce(p_patch->>'flight_schedule', flight_schedule),
    phone = coalesce(p_patch->>'phone', phone),
    email = coalesce(p_patch->>'email', email),
    bank_info = coalesce(p_patch->>'bank_info', bank_info),
    bank_account = coalesce(p_patch->>'bank_account', bank_account),
    bank_holder = coalesce(p_patch->>'bank_holder', bank_holder),
    bank_branch = coalesce(p_patch->>'bank_branch', bank_branch),
    tax_id = coalesce(p_patch->>'tax_id', tax_id),
    notes = coalesce(p_patch->>'notes', notes),
    tags = coalesce(array(select jsonb_array_elements_text(p_patch->'tags')), tags),
    past_brands = coalesce(array(select jsonb_array_elements_text(p_patch->'past_brands')), past_brands),
    source_sheets = coalesce(array(select jsonb_array_elements_text(p_patch->'source_sheets')), source_sheets),
    campaign_names = names,
    total_campaigns = greatest(k.total_campaigns, r.total_campaigns, cardinality(names))
  where id = p_keep;
end $$;

revoke all on function merge_koc(uuid, uuid, jsonb, uuid) from public, anon, authenticated;
grant execute on function merge_koc(uuid, uuid, jsonb, uuid) to service_role;

-- Độ đầy đủ của KOC (0-3): followers, cast báo giá, phí hợp đồng. Dùng để xếp KOC đủ thông tin lên trước.
alter table koc add column if not exists data_score smallint generated always as (
  (coalesce(followers, 0) > 0)::int
  + (coalesce(cast_tt, 0) > 0 or fee_type is not null)::int
  + (coalesce(cast_hd, 0) > 0)::int
) stored;
create index if not exists koc_score_created_idx on koc (data_score desc, created_at desc, id);

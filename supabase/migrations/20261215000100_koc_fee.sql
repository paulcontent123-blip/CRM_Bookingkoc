-- Hình thức phí của "Cast báo giá". NULL = một số tiền cụ thể (cast_tt).
-- 'free' | 'affiliate' (mẫu + hoa hồng) | 'range' (cast_tt đến fee_max) | 'deal' (thỏa thuận, ghi ở fee_note)
alter table koc add column if not exists fee_type text;
alter table koc add column if not exists fee_max bigint;
alter table koc add column if not exists fee_note text;

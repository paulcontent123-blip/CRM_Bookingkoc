-- Kết quả sau khi air và theo dõi thanh toán, theo từng KOC trong campaign.
alter table campaign_koc add column if not exists video_url text;
alter table campaign_koc add column if not exists air_date date;
alter table campaign_koc add column if not exists views bigint;
alter table campaign_koc add column if not exists likes bigint;
alter table campaign_koc add column if not exists comments bigint;
alter table campaign_koc add column if not exists advance bigint;  -- đã tạm ứng
alter table campaign_koc add column if not exists paid bigint;     -- đã thanh toán (ngoài tạm ứng)
alter table campaign_koc add column if not exists pay_due date;

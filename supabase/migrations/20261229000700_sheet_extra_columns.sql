-- Cột lạ trong sheet (hệ thống chưa biết): lưu tên cột -> giá trị, không cần thêm cột database mỗi lần.
-- Nằm trong koc_identity nên chỉ admin xem được, vì không biết trước cột mới chứa gì.
alter table koc_identity add column if not exists extra jsonb not null default '{}';

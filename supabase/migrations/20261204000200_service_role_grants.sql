-- Chỉ máy chủ (service_role) được truy cập bảng; anon và authenticated không được cấp quyền.
grant usage on schema public to service_role;
grant select, insert, update, delete on table users, koc, brands, campaigns, campaign_koc, documents to service_role;

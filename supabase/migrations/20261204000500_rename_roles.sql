-- tong -> admin, db_camp -> koc_campaign
alter table users drop constraint if exists users_role_check;
update users set role = 'admin' where role = 'tong';
update users set role = 'koc_campaign' where role = 'db_camp';
alter table users alter column role set default 'koc_campaign';
alter table users add constraint users_role_check check (role in ('admin', 'koc_campaign'));

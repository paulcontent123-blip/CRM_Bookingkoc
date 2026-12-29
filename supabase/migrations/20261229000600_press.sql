-- Báo chí: tờ báo đã hợp tác và bảng giá của từng báo (mỗi vị trí / hạng mục một dòng).
create table if not exists press_outlets (
  id            uuid primary key default gen_random_uuid(),
  name          text not null,
  link          text,
  rate_card_url text,   -- trang hoặc file báo giá của toà soạn
  contact_name  text,
  phone         text,
  email         text,
  discount      text,   -- chiết khấu đã thoả thuận
  notes         text,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);
create table if not exists press_rates (
  id          uuid primary key default gen_random_uuid(),
  outlet_id   uuid not null references press_outlets(id) on delete cascade,
  category    text,     -- loại: banner CPD, CPM, rich media, bài PR, fanpage...
  position    text not null,  -- vị trí hoặc tên gói
  size        text,
  placement   text,     -- chuyên mục áp dụng
  unit        text,     -- đơn vị tính: tuần, ngày, bài, 1.000 lượt...
  list_price  bigint,   -- giá niêm yết
  cast_tt     bigint,
  cast_hd     bigint,
  reach       text,     -- hiệu quả dự kiến
  demo_url    text,
  notes       text,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);
create index if not exists press_rates_outlet_idx on press_rates (outlet_id);
alter table press_outlets enable row level security;
alter table press_rates enable row level security;
grant select, insert, update, delete on table press_outlets, press_rates to service_role;
create or replace trigger press_outlets_updated_at before update on press_outlets for each row execute function set_updated_at();
create or replace trigger press_rates_updated_at before update on press_rates for each row execute function set_updated_at();

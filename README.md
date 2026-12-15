# BookingKOC CRM — VEA Group

Next.js 15 + React 19 + TypeScript + Supabase. Tài liệu lưu ở Supabase Storage.

```
npm install
# điền .env theo .env.example
npm run db:migrate     # tạo / cập nhật bảng
npm run import:data    # nạp data/*.json (chỉ khi bảng trống)
npm run create:admin   # tạo tài khoản đăng nhập
npm run dev            # http://localhost:3000
```

Quyền `admin` dùng mọi trang; `koc_campaign` không thấy mục Hệ thống.

Biến môi trường tùy chọn: `CRON_SECRET` (kiểm tra sheet hằng ngày), `YOUTUBE_API_KEY` (số liệu YouTube).
`data/` chứa SĐT và STK thật nên nằm trong `.gitignore`.

## Cấu trúc

```
app/
  login/                 đăng nhập
  (crm)/                 dashboard, koc, quotes, campaigns, docs, templates, analytics, activity, import, settings
  api/                   auth, koc, quotes, campaigns, documents, import, cron, stats, users, activity
components/              khung giao diện, modal, koc/, campaigns/
lib/                     kiểu dữ liệu, định dạng, lọc, api-client (dùng ở trình duyệt)
lib/server/              config, supabase, auth, api, activity, youtube, validation, repos/ (chỉ máy chủ)
types/                   kiểu dùng chung cho phiên đăng nhập và quyền
supabase/migrations/     schema database (supabase/schema.sql chỉ để hiển thị trong trang Cài đặt)
scripts/                 tách dữ liệu, tạo admin, import dữ liệu
data/                    dữ liệu demo (không commit)
```

Số KOC của campaign do database tự tính từ bảng campaign_koc.

Chưa làm: tự điền hợp đồng từ file Word mẫu, Job Booking, số liệu TikTok/Facebook.

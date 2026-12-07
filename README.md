# BookingKOC CRM — VEA Group

Next.js 15 + React 19 + TypeScript + Supabase. Cloudinary chưa dùng.

```
npm install
# điền .env theo .env.example
npm run db:migrate     # tạo / cập nhật bảng
npm run import:data    # nạp data/*.json (chỉ khi bảng trống)
npm run create:admin   # tạo tài khoản đăng nhập
npm run dev            # http://localhost:3000
```

Quyền `admin` dùng mọi trang; `koc_campaign` không vào Đồng bộ Drive và Cài đặt.
`data/` chứa SĐT và STK thật nên nằm trong `.gitignore`.

## Cấu trúc

```
app/
  login/                 đăng nhập
  (crm)/                 dashboard, koc, campaigns, docs, templates, analytics, import, settings
  api/                   auth, koc, campaigns, brands, documents, import, upload, stats, users
components/              khung giao diện, modal, koc/, campaigns/
lib/                     kiểu dữ liệu, định dạng, lọc, api-client (dùng ở trình duyệt)
lib/server/              config, supabase, auth, api, cloudinary, validation, repos/ (chỉ máy chủ)
types/                   kiểu dùng chung cho phiên đăng nhập và quyền
supabase/migrations/     schema database (supabase/schema.sql chỉ để hiển thị trong trang Cài đặt)
scripts/                 tách dữ liệu, tạo admin, import dữ liệu
data/                    dữ liệu demo (không commit)
```

Số KOC của campaign do database tự tính từ bảng campaign_koc.

Chưa triển khai (trả 501): xoá KOC/campaign, brands, documents, upload, quản lý users.

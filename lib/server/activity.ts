import 'server-only';
import type { SessionUser } from '@/types/auth';
import { getSupabase } from './supabase';

// [phương thức + đường dẫn, mô tả, bảng để tra tên đối tượng]
const RULES: [RegExp, string, string?][] = [
  [/^POST \/api\/koc$/, 'Thêm KOC'],
  [/^PATCH \/api\/koc\/([^/]+)$/, 'Sửa KOC', 'koc'],
  [/^DELETE \/api\/koc\/([^/]+)$/, 'Xóa KOC', 'koc'],
  [/^PATCH \/api\/koc\/([^/]+)\/payment$/, 'Sửa thông tin thanh toán', 'koc'],
  [/^POST \/api\/koc\/bulk$/, 'Thao tác hàng loạt KOC'],
  [/^POST \/api\/koc\/duplicates\/merge(-safe)?$/, 'Gộp KOC trùng'],
  [/^POST \/api\/koc\/sync$/, 'Đối soát số campaign'],
  [/^PATCH \/api\/quotes$/, 'Cập nhật báo giá'],
  [/^POST \/api\/campaigns$/, 'Tạo campaign'],
  [/^PATCH \/api\/campaigns\/([^/]+)$/, 'Sửa campaign', 'campaigns'],
  [/^DELETE \/api\/campaigns\/([^/]+)$/, 'Xóa campaign', 'campaigns'],
  [/^POST \/api\/campaigns\/([^/]+)\/koc$/, 'Thêm KOC vào campaign', 'campaigns'],
  [/^PATCH \/api\/campaigns\/([^/]+)\/koc$/, 'Đổi tiến độ KOC', 'campaigns'],
  [/^PATCH \/api\/campaigns\/([^/]+)\/tracking$/, 'Cập nhật kết quả / thanh toán', 'campaigns'],
  [/^POST \/api\/campaigns\/([^/]+)\/bulk$/, 'Thêm nhiều KOC vào campaign', 'campaigns'],
  [/^PATCH \/api\/campaigns\/([^/]+)\/finance$/, 'Cập nhật doanh thu / chi phí', 'campaigns'],
  [/^DELETE \/api\/campaigns\/([^/]+)\/koc$/, 'Gỡ KOC khỏi campaign', 'campaigns'],
  [/^POST \/api\/jobs$/, 'Đăng job'],
  [/^PATCH \/api\/jobs\/([^/]+)$/, 'Sửa job', 'jobs'],
  [/^DELETE \/api\/jobs\/([^/]+)$/, 'Xóa job', 'jobs'],
  [/^POST \/api\/jobs\/([^/]+)\/koc$/, 'Cập nhật KOC trong job', 'jobs'],
  [/^DELETE \/api\/jobs\/([^/]+)\/koc$/, 'Gỡ KOC khỏi job', 'jobs'],
  [/^POST \/api\/showcases$/, 'Tạo bài showcase'],
  [/^PATCH \/api\/showcases\/([^/]+)$/, 'Sửa / đăng bài showcase'],
  [/^DELETE \/api\/showcases\/([^/]+)$/, 'Xóa bài showcase'],
  [/^POST \/api\/documents$/, 'Tải tài liệu lên'],
  [/^DELETE \/api\/documents\/([^/]+)$/, 'Xóa tài liệu', 'documents'],
  [/^POST \/api\/users$/, 'Tạo tài khoản'],
  [/^PATCH \/api\/users\/([^/]+)$/, 'Sửa tài khoản', 'users'],
  [/^POST \/api\/import\/sheet$/, 'Nhập KOC từ sheet'],
  [/^POST \/api\/import\/campaign$/, 'Đồng bộ campaign từ sheet'],
  [/^POST \/api\/press$/, 'Thêm tờ báo'],
  [/^PATCH \/api\/press\/([^/]+)$/, 'Sửa tờ báo', 'press_outlets'],
  [/^DELETE \/api\/press\/([^/]+)$/, 'Xóa tờ báo', 'press_outlets'],
  [/^POST \/api\/press\/([^/]+)\/rates$/, 'Thêm giá báo chí', 'press_outlets'],
  [/^PATCH \/api\/press\/rates\/([^/]+)$/, 'Sửa giá báo chí', 'press_rates'],
  [/^DELETE \/api\/press\/rates\/([^/]+)$/, 'Xóa giá báo chí', 'press_rates'],
  [/^POST \/api\/ooh$/, 'Thêm trang quảng cáo OOH'],
  [/^PATCH \/api\/ooh\/([^/]+)$/, 'Sửa trang quảng cáo OOH', 'ooh_ads'],
  [/^DELETE \/api\/ooh\/([^/]+)$/, 'Xóa trang quảng cáo OOH', 'ooh_ads'],
  [/^POST \/api\/ooh\/([^/]+)\/(?:images|drive)$/, 'Thêm ảnh quảng cáo OOH', 'ooh_ads'],
  [/^DELETE \/api\/ooh\/images\/([^/]+)$/, 'Xóa ảnh quảng cáo OOH', 'ooh_images'],
  [/^POST \/api\/identity-files$/, 'Tải ảnh CCCD lên'],
  [/^DELETE \/api\/identity-files\/([^/]+)$/, 'Xóa ảnh CCCD', 'koc_identity_files'],
  [/^POST \/api\/auth\/password$/, 'Đổi mật khẩu'],
];

/** Chạy trước thao tác (để còn lấy được tên khi xóa); trả về hàm ghi nhật ký. Lỗi ghi log không chặn thao tác. */
export async function prepareLog(req: Request, user: SessionUser): Promise<(res: Response) => Promise<void>> {
  const noop = async () => {};
  try {
    const key = `${req.method} ${new URL(req.url).pathname}`;
    const rule = RULES.find(([re]) => re.test(key));
    if (!rule) return noop;
    const [re, action, table] = rule;
    const body = req.method === 'DELETE' ? null : await req.clone().json().catch(() => null);
    if (body?.apply === false) return noop; // chỉ xem trước
    const id = key.match(re)?.[1];
    let target: string | null = body?.name || body?.title || null;
    if (table && id) {
      const { data } = await getSupabase().from(table).select('*').eq('id', id).maybeSingle();
      target = data?.name || data?.file_name || data?.title || data?.position || data?.email || id;
    }
    return async (res) => {
      if (!res.ok) return;
      const { error } = await getSupabase().from('activity_log').insert({ user_name: user.name || user.email, action, target });
      if (error) console.error('activity_log', error.message);
    };
  } catch (e) {
    console.error('activity_log', e);
    return noop;
  }
}

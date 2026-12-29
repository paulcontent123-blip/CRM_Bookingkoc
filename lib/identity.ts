/** Cột của bảng koc_identity và tên hiển thị. */
export const IDENTITY_LABELS = {
  legal_name: 'Họ và tên',
  id_number: 'Số CCCD',
  id_issue_date: 'Ngày cấp',
  id_issue_place: 'Nơi cấp',
  address: 'Địa chỉ',
  id_photo_url: 'Ảnh CCCD',
  signature_url: 'Chữ ký mẫu',
  authorization_url: 'Giấy uỷ quyền',
} as const;

export type IdentityField = keyof typeof IDENTITY_LABELS;
export const IDENTITY_FIELDS = Object.keys(IDENTITY_LABELS) as IdentityField[];
/** extra: cột trên sheet mà hệ thống chưa biết (tên cột -> giá trị). */
export type KocIdentity = Partial<Record<IdentityField, string | null>> & { extra?: Record<string, string> | null };

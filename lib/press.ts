/** Ô nhập của tờ báo và của một dòng bảng giá; dùng chung cho form và kiểm tra dữ liệu. */
export type PressType = 'text' | 'url' | 'money';
export interface PressField { key: string; label: string; type: PressType; required?: boolean; hint?: string }

export const OUTLET_FIELDS: PressField[] = [
  { key: 'name', label: 'Tên tờ báo', type: 'text', required: true, hint: 'VD: 24h' },
  { key: 'link', label: 'Link trang báo', type: 'url' },
  { key: 'rate_card_url', label: 'Link báo giá', type: 'url' },
  { key: 'contact_name', label: 'Người liên hệ', type: 'text' },
  { key: 'phone', label: 'SĐT', type: 'text' },
  { key: 'email', label: 'Email', type: 'text' },
  { key: 'discount', label: 'Chiết khấu', type: 'text', hint: 'VD: 30% trên giá niêm yết' },
  { key: 'notes', label: 'Ghi chú', type: 'text', hint: 'VD: giá chưa gồm VAT, mua tối thiểu 10 triệu' },
];

export const RATE_FIELDS: PressField[] = [
  { key: 'category', label: 'Loại', type: 'text', hint: 'VD: Banner CPD, Rich Media, Bài PR, Fanpage' },
  { key: 'position', label: 'Vị trí / gói', type: 'text', required: true, hint: 'VD: Top Billboard' },
  { key: 'size', label: 'Kích thước', type: 'text', hint: 'VD: 300x600' },
  { key: 'placement', label: 'Chuyên mục áp dụng', type: 'text', hint: 'VD: Trang chủ' },
  { key: 'unit', label: 'Đơn vị tính', type: 'text', hint: 'VD: tuần, ngày, bài, 1.000 lượt' },
  { key: 'list_price', label: 'Giá niêm yết', type: 'money' },
  { key: 'cast_tt', label: 'Cast TT', type: 'money' },
  { key: 'cast_hd', label: 'Cast HĐ', type: 'money' },
  { key: 'reach', label: 'Hiệu quả dự kiến', type: 'text' },
  { key: 'demo_url', label: 'Link demo', type: 'url' },
  { key: 'notes', label: 'Ghi chú', type: 'text' },
];

export type PressValues = Record<string, string | number | null>;
export type PressRate = { id: string; position: string } & Record<string, string | number | null>;
export interface PressOutlet {
  id: string; name: string; rates: PressRate[];
  link: string | null; rate_card_url: string | null; contact_name: string | null; phone: string | null; email: string | null; discount: string | null; notes: string | null;
}

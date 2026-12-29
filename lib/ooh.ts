import type { PressField } from './press';

export const OOH_FIELDS: PressField[] = [
  { key: 'name', label: 'Tên trang quảng cáo', type: 'text', required: true, hint: 'VD: Billboard ngã tư Hàng Xanh' },
  { key: 'format', label: 'Loại', type: 'text', hint: 'VD: Poster, Banner, Billboard, LED' },
  { key: 'size', label: 'Kích thước', type: 'text', hint: 'VD: 4m x 8m' },
  { key: 'address', label: 'Địa chỉ đặt', type: 'text' },
  { key: 'city', label: 'Tỉnh / thành', type: 'text' },
  { key: 'link', label: 'Link bản đồ / giới thiệu', type: 'url' },
  { key: 'unit', label: 'Đơn vị tính', type: 'text', hint: 'VD: tháng, tuần' },
  { key: 'list_price', label: 'Giá niêm yết', type: 'money' },
  { key: 'cast_tt', label: 'Cast TT', type: 'money' },
  { key: 'cast_hd', label: 'Cast HĐ', type: 'money' },
  { key: 'reach', label: 'Lượt tiếp cận dự kiến', type: 'text' },
  { key: 'vendor', label: 'Đơn vị cho thuê', type: 'text' },
  { key: 'contact_name', label: 'Người liên hệ', type: 'text' },
  { key: 'phone', label: 'SĐT', type: 'text' },
  { key: 'email', label: 'Email', type: 'text' },
  { key: 'discount', label: 'Chiết khấu', type: 'text' },
  { key: 'notes', label: 'Ghi chú', type: 'text' },
];

/** Một lớp trên bản thiết kế. x, y, w tính theo điểm ảnh của khung. */
export type Layer =
  | { type: 'text'; x: number; y: number; text: string; size: number; color: string; bold: boolean; align: 'left' | 'center' | 'right' }
  | { type: 'image'; x: number; y: number; w: number; image: string };
export interface Design { width: number; height: number; background: string; layers: Layer[] }

export const PRESETS: [string, number, number][] = [['Poster dọc', 1080, 1350], ['Banner ngang', 1920, 640], ['Vuông', 1080, 1080], ['Billboard', 1600, 800], ['Standee', 800, 1800]];

export interface OohImage { id: string; name: string; design: Design | null; created_at: string }
export interface OohAd { id: string; name: string; images: OohImage[]; [key: string]: unknown }

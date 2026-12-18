import { fmtMoney, zeroMoney } from './format';
import { currentMarket } from './market';
import type { Koc } from './types';

/** "Cast báo giá" là giá riêng của KOC (cast_tt), "Phí hợp đồng" là số ghi trong hợp đồng (cast_hd). */
export const FEE_TYPES = ['free', 'affiliate', 'range', 'deal'] as const;
export const FEE_TYPE_LABELS: Record<(typeof FEE_TYPES)[number], string> = {
  free: 'Free (miễn phí)',
  affiliate: 'Mẫu + Affiliate',
  range: 'Khoảng giá',
  deal: 'Thỏa thuận',
};

/** Các mức trong bộ lọc; khoảng số là [từ, đến). */
export const FEE_FILTERS: { value: string; label: string; range?: [number, number] }[] = [
  { value: 'free', label: 'Free' },
  { value: 'affiliate', label: 'Mẫu + Affiliate' },
  { value: 'deal', label: 'Thỏa thuận' },
  { value: 'lt1', label: 'Dưới 1 triệu', range: [0, 1e6] },
  { value: '1-5', label: '1 – 5 triệu', range: [1e6, 5e6] },
  { value: '5-20', label: '5 – 20 triệu', range: [5e6, 20e6] },
  { value: 'gt20', label: 'Từ 20 triệu', range: [20e6, 1e15] },
  { value: 'none', label: 'Chưa có giá' },
];

const USD_LEVELS: Record<string, [string, [number, number]]> = {
  lt1: ['Dưới $50', [0, 50]], '1-5': ['$50 – $200', [50, 200]], '5-20': ['$200 – $1,000', [200, 1000]], gt20: ['Từ $1,000', [1000, 1e15]],
};

/** Mức lọc theo tiền của thị trường đang xem. */
export const feeFilters = () => (currentMarket() === 'global'
  ? FEE_FILTERS.map((f) => (USD_LEVELS[f.value] ? { value: f.value, label: USD_LEVELS[f.value][0], range: USD_LEVELS[f.value][1] } : f))
  : FEE_FILTERS);

export function fmtQuote(k: Partial<Koc>): string {
  if (k.fee_type === 'free') return 'Free';
  if (k.fee_type === 'affiliate') return 'Mẫu+Affiliate';
  if (k.fee_type === 'deal') return k.fee_note ? `Thỏa thuận: ${k.fee_note}` : 'Thỏa thuận';
  if (k.fee_type === 'range') return `${fmtMoney(k.cast_tt) || zeroMoney()} – ${fmtMoney(k.fee_max) || '?'}`;
  if (k.koc_type === 'freecast') return 'Mẫu+Affiliate';
  return fmtMoney(k.cast_tt);
}

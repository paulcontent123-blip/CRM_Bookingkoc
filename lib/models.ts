import { fmtMoney, fmtNum } from './format';

export const MODEL_STATUS = { pending: '⏳ Chờ duyệt', active: '✅ Hoạt động', inactive: '⏸ Ngưng', rejected: '❌ Từ chối' } as const;
export const MODEL_PLATFORMS = ['tiktok', 'instagram', 'facebook', 'youtube', 'threads'];

export interface Model {
  id: string;
  name: string;
  status: keyof typeof MODEL_STATUS;
  photo_url: string | null;
  platform: string | null;
  channel_url: string | null;
  followers: number | null;
  engagement: string | null;
  niche: string | null;
  currency: 'VND' | 'USD';
  rate_min: number | null;
  rate_max: number | null;
  phone: string | null;
  email: string | null;
  location: string | null;
  bio: string | null;
  notes: string | null;
  portfolio: string[];
}

export function fmtRate(m: Pick<Model, 'currency' | 'rate_min' | 'rate_max'>): string {
  const one = (n: number) => (m.currency === 'USD' ? `$${fmtNum(n)}` : fmtMoney(n));
  const [a, b] = [m.rate_min, m.rate_max];
  if (a && b && a !== b) return `${one(a)} – ${one(b)}`;
  return a || b ? one((a || b)!) : '';
}

import { currentMarket } from './market';
import { INFLUENCER_TYPES } from './constants';

export const fmtNum = (n?: number | null) => (n || 0).toLocaleString('vi-VN');

export const zeroMoney = () => (currentMarket() === 'global' ? '$0' : '0₫');

export function fmtMoney(n?: number | null) {
  if (!n) return '';
  if (currentMarket() === 'global') return '$' + fmtNum(n);
  if (n >= 1e9) return (n / 1e9).toFixed(1).replace('.0', '') + ' tỷ';
  if (n >= 1e6) return (n / 1e6).toFixed(1).replace('.0', '') + 'M₫';
  if (n >= 1e3) return (n / 1e3).toFixed(0) + 'K₫';
  return fmtNum(n) + '₫';
}

export function fmtFollowers(n?: number | null) {
  if (!n) return '';
  if (n >= 1e6) return (n / 1e6).toFixed(1).replace('.0', '') + 'M';
  if (n >= 1e3) return (n / 1e3).toFixed(0) + 'K';
  return String(n);
}

/** Chuyển "48.6K" / "1.2M" / 5000 về số. */
export function parseFollowers(v: unknown): number | null {
  if (typeof v === 'number') return v;
  if (typeof v !== 'string') return null;
  const m = v.trim().match(/^([\d.,]+)\s*([KkMm])?/);
  if (!m) return null;
  const unit = m[2]?.toUpperCase();
  const num = unit ? parseFloat(m[1].replace(',', '.')) : parseInt(m[1].replace(/[.,]/g, ''), 10);
  if (Number.isNaN(num)) return null;
  return Math.round(num * (unit === 'M' ? 1e6 : unit === 'K' ? 1e3 : 1));
}

export function avatarColor(name: string) {
  const colors = ['#C8541A', '#059669', '#2563EB', '#7C3AED', '#D97706', '#DC2626', '#0891B2', '#65A30D'];
  let h = 0;
  for (const c of name || '') h = (h * 31 + c.charCodeAt(0)) % colors.length;
  return colors[Math.abs(h) % colors.length];
}

export const initials = (name: string) => (name || '?').split(' ').map((w) => w[0]).join('').slice(0, 2).toUpperCase();

export function shortLink(url?: string | null) {
  if (!url || url.includes('placeholder.vea')) return '—';
  return url.replace(/https?:\/\/(www\.)?/, '').replace(/\/$/, '').slice(0, 40);
}

/** Chỉ cho phép link http(s), chặn javascript: từ dữ liệu import. */
export function safeUrl(url?: string | null) {
  if (!url) return '#';
  if (/^https?:\/\//i.test(url)) return url;
  return /^[\w-]+(\.[\w-]+)+(\/|$)/.test(url) ? `https://${url}` : '#';
}

export function normalizePlatformUrl(url: string) {
  if (!url) return '';
  const u = url.trim().replace(/\s+/g, '');
  const tt = u.match(/tiktok\.com\/@([^/?#]+)/);
  if (tt) return `https://www.tiktok.com/@${tt[1]}`;
  const th = u.match(/threads\.net\/@?([^/?#]+)/);
  if (th) return `https://www.threads.net/@${th[1]}`;
  return u.replace(/\/+$/, '');
}

export function kocTypeLabel(t?: string) {
  if (!t || INFLUENCER_TYPES.includes(t)) return 'Influencer';
  const m: Record<string, string> = { seeding: 'Seeding', foreign: 'Foreign KOC', freecast: 'Freecast Affiliate', livestream: 'Livestream KOC', model: 'Hoa hậu / Model' };
  return m[t] || t;
}

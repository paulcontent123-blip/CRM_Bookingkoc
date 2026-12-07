import { INFLUENCER_TYPES } from '@/lib/constants';
import { kocTypeLabel } from '@/lib/format';

export function KocStatusBadge({ status }: { status?: string }) {
  const m: Record<string, string> = { active: '✅ Active', pending: '⏳ Pending', data_only: '📋 Data only', blacklisted: '🚫 Blacklist', blocked: '🚫 Blocked' };
  return <span className={`badge badge-${status}`}>{(status && m[status]) || status || '—'}</span>;
}

/** Influencer thường không có badge; truyền fallback để hiện chữ thay thế. */
export function KocTypeBadge({ type, fallback = false }: { type?: string; fallback?: boolean }) {
  if (!type || INFLUENCER_TYPES.includes(type)) {
    return fallback ? <span style={{ fontSize: 12, color: 'var(--fg3)' }}>{kocTypeLabel(type)}</span> : null;
  }
  const icons: Record<string, string> = { seeding: '🌿 Seeding', foreign: '✈️ Foreign', freecast: '💜 Freecast', livestream: '📡 Livestream', model: '👑 Hoa hậu/Model' };
  return <span className={`badge badge-${type}`}>{icons[type] || type}</span>;
}

export function CampaignStatusBadge({ status }: { status?: string }) {
  const m: Record<string, string> = { active: '🟢 Active', planning: '🔵 Planning', completed: '✅ Done', cancelled: '❌ Huỷ' };
  return <span className={`badge badge-${status}`}>{(status && m[status]) || status || '—'}</span>;
}

export function CampaignProgressBadge({ status }: { status?: string }) {
  const m: Record<string, [string, string]> = {
    active: ['badge-pending', '🟡 Đang triển khai'],
    completed: ['badge-active', '✅ Đã hoàn tất'],
    cancelled: ['badge-blacklisted', '❌ Cancel'],
    planning: ['badge-data_only', '🔵 Planning'],
  };
  const [cls, label] = (status && m[status]) || ['badge-data_only', status || '—'];
  return <span className={`badge ${cls}`}>{label}</span>;
}

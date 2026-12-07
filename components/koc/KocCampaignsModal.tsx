'use client';

import Modal from '@/components/Modal';
import type { KocCampaignList } from '@/lib/types';
import { useApi } from '@/lib/use-api';

const ICONS: Record<string, string> = { active: '🟢', completed: '✅', cancelled: '❌', deal: '🤝' };

export default function KocCampaignsModal({ id }: { id: string }) {
  const { data, error } = useApi<KocCampaignList>(`/koc/${id}/campaigns`);
  if (!data) return <Modal title="📋 Campaigns">{error || '⏳ Đang tải...'}</Modal>;
  const details = data.items;
  const active = details.filter((d) => d.camp?.status !== 'cancelled');
  const cancelled = details.filter((d) => d.camp?.status === 'cancelled');

  const rows = (list: typeof details) =>
    list.map(({ name, camp }) => (
      <div key={name} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '7px 0', borderBottom: '1px solid var(--border)', fontSize: 13 }}>
        <span style={{ fontWeight: 600 }}>{name}</span>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          {camp?.brand_name && camp.brand_name !== name && <span style={{ fontSize: 11, color: 'var(--fg3)' }}>{camp.brand_name}</span>}
          {camp
            ? <span style={{ fontSize: 11 }}>{ICONS[camp.status || ''] || '📁'} {camp.status}</span>
            : <span style={{ fontSize: 10, color: 'var(--fg3)' }}>—</span>}
        </div>
      </div>
    ));

  return (
    <Modal title={`📋 Campaigns của ${data.name}`}>
      <div style={{ marginBottom: 8 }}>
        <strong>{data.name}</strong> — <span style={{ color: 'var(--org)' }}>{active.length} campaigns</span>
        {cancelled.length > 0 && <span style={{ color: 'var(--fg3)', fontSize: 12 }}> (+{cancelled.length} đã hủy, không tính)</span>}
      </div>
      {active.length ? <div style={{ marginBottom: 12 }}>{rows(active)}</div> : <div style={{ color: 'var(--fg3)', fontSize: 13, marginBottom: 12 }}>Chưa có campaign nào.</div>}
      {cancelled.length > 0 && (
        <div style={{ marginTop: 8 }}>
          <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--fg3)', textTransform: 'uppercase', marginBottom: 4 }}>Đã hủy (không tính)</div>
          {rows(cancelled)}
        </div>
      )}
    </Modal>
  );
}

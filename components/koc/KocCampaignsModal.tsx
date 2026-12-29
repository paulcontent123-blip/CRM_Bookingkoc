'use client';

import { CampaignStatusBadge } from '@/components/badges';
import CampaignFormModal from '@/components/campaigns/CampaignFormModal';
import { useCrm } from '@/components/CrmProvider';
import Modal from '@/components/Modal';
import type { KocCampaignList } from '@/lib/types';
import { workLabel } from '@/lib/work';
import { useApi } from '@/lib/use-api';

export default function KocCampaignsModal({ id }: { id: string }) {
  const { openModal } = useCrm();
  const { data, error } = useApi<KocCampaignList>(`/koc/${id}/campaigns`);
  if (!data) return <Modal title="📋 Campaigns">{error || '⏳ Đang tải...'}</Modal>;
  const details = data.items;
  const active = details.filter((d) => d.camp?.status !== 'cancelled');
  const cancelled = details.filter((d) => d.camp?.status === 'cancelled');

  const rows = (list: typeof details) =>
    list.map(({ name, videos, rounds, camp }) => (
      <div key={name} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '7px 0', borderBottom: '1px solid var(--border)', fontSize: 13 }}>
        <span style={{ fontWeight: 600 }}>{name}{videos !== null && <small style={{ fontWeight: 400, color: 'var(--fg3)', marginLeft: 8 }}>{workLabel(videos, rounds)}</small>}</span>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          {camp?.brand_name && camp.brand_name !== name && <span style={{ fontSize: 11, color: 'var(--fg3)' }}>{camp.brand_name}</span>}
          {camp
            ? <CampaignStatusBadge status={camp.status} />
            : <span title="Chưa có campaign này trong hệ thống" style={{ fontSize: 10, color: 'var(--fg3)' }}>— chưa có</span>}
        </div>
      </div>
    ));

  return (
    <Modal title={`📋 Campaigns của ${data.name}`}>
      <div style={{ marginBottom: 8 }}>
        <strong>{data.name}</strong> — <span style={{ color: 'var(--org)' }}>{active.length} campaigns</span>
        {active.some((d) => d.videos !== null) && <span style={{ fontSize: 12, color: 'var(--fg2)' }}> · tổng {workLabel(active.reduce((s, d) => s + (d.videos || 0), 0), active.reduce((s, d) => s + (d.rounds || 0), 0))}</span>}
        {cancelled.length > 0 && <span style={{ color: 'var(--fg3)', fontSize: 12 }}> (+{cancelled.length} đã hủy, không tính)</span>}
      </div>
      {active.length ? <div style={{ marginBottom: 12 }}>{rows(active)}</div> : <div style={{ color: 'var(--fg3)', fontSize: 13, marginBottom: 12 }}>Chưa có campaign nào.</div>}
      {details.some((d) => !d.camp) && (
        <div style={{ fontSize: 12, color: 'var(--fg3)', marginBottom: 10 }}>
          &quot;— chưa có&quot;: tên campaign lấy từ dữ liệu cũ của KOC, chưa có campaign trùng tên trong hệ thống.
          <button className="btn btn-ghost btn-sm" style={{ marginLeft: 6 }} onClick={() => openModal(<CampaignFormModal key="new" />)}>+ Tạo campaign</button>
        </div>
      )}
      {cancelled.length > 0 && (
        <div style={{ marginTop: 8 }}>
          <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--fg3)', textTransform: 'uppercase', marginBottom: 4 }}>Đã hủy (không tính)</div>
          {rows(cancelled)}
        </div>
      )}
    </Modal>
  );
}

'use client';

import { CampaignStatusBadge } from '@/components/badges';
import { useCrm } from '@/components/CrmProvider';
import Modal from '@/components/Modal';
import { fmtMoney } from '@/lib/format';
import CampaignMembers from './CampaignMembers';
import CampaignFormModal from './CampaignFormModal';

export default function CampaignDetailModal({ id }: { id: string }) {
  const { campaigns, openModal } = useCrm();
  const c = campaigns.find((x) => x.id === id);
  if (!c) return null;
  const card = { background: 'var(--bg)', borderRadius: 8, padding: 12 };
  const label = { fontSize: 10, color: 'var(--fg3)', textTransform: 'uppercase' as const };
  return (
    <Modal title={c.name} footer={<button className="btn btn-ghost btn-sm" onClick={() => openModal(<CampaignFormModal key={id} id={id} />)}>✏️ Sửa Campaign</button>}>
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10, marginBottom: 14 }}>
        <div style={card}><div style={label}>Brand</div><div style={{ fontWeight: 700, marginTop: 3 }}>{c.brand_name || '—'}</div></div>
        <div style={card}><div style={label}>Trạng thái</div><div style={{ marginTop: 3 }}><CampaignStatusBadge status={c.status} /></div></div>
        <div style={card}><div style={label}>Ngân sách</div><div style={{ fontWeight: 700, color: 'var(--blue)', marginTop: 3 }}>{fmtMoney(c.total_budget) || '—'}</div></div>
        <div style={card}><div style={label}>Số KOC</div><div style={{ fontWeight: 700, fontSize: 20, marginTop: 3 }}>{c.koc_count || 0}</div></div>
      </div>
      {c.start_date && <p style={{ fontSize: 12, color: 'var(--fg2)' }}>Thời gian: {c.start_date}{c.end_date ? ` → ${c.end_date}` : ''}</p>}
      <CampaignMembers campaignId={id} />
    </Modal>
  );
}

'use client';

import { CampaignStatusBadge } from '@/components/badges';
import { useCrm } from '@/components/CrmProvider';
import Modal from '@/components/Modal';
import { fmtMoney } from '@/lib/format';
import { errorText, send } from '@/lib/api-client';
import DocumentsPanel from '@/components/documents/DocumentsPanel';
import CampaignMembers from './CampaignMembers';
import CampaignFormModal from './CampaignFormModal';

export default function CampaignDetailModal({ id }: { id: string }) {
  const { campaigns, openModal, closeModal, reloadCampaigns, user, toast } = useCrm();
  const c = campaigns.find((x) => x.id === id);
  if (!c) return null;
  async function remove() {
    const n = c!.koc_count || 0;
    const warn = n ? `\nĐang có ${n} KOC trong campaign, các liên kết này cũng bị xóa (KOC vẫn giữ nguyên).` : '';
    if (!window.confirm(`XÓA VĨNH VIỄN campaign "${c!.name}"?${warn}\nKhông thể hoàn tác.`)) return;
    try {
      await send('DELETE', '/campaigns/' + id);
      toast('🗑️ Đã xóa ' + c!.name, 'green');
      await reloadCampaigns();
      closeModal();
    } catch (e) {
      toast(errorText(e), 'red');
    }
  }

  const card = { background: 'var(--bg)', borderRadius: 8, padding: 12 };
  const label = { fontSize: 10, color: 'var(--fg3)', textTransform: 'uppercase' as const };
  return (
    <Modal title={c.name} footer={<>
      <button className="btn btn-ghost btn-sm" onClick={() => openModal(<CampaignFormModal key={id} id={id} />)}>✏️ Sửa Campaign</button>
      {user?.role === 'admin' && <button className="btn btn-danger btn-sm" onClick={remove}>🗑️ Xóa</button>}
    </>}>
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10, marginBottom: 14 }}>
        {c.brand_name && <div style={card}><div style={label}>Brand</div><div style={{ fontWeight: 700, marginTop: 3 }}>{c.brand_name}</div></div>}
        <div style={card}><div style={label}>Trạng thái</div><div style={{ marginTop: 3 }}><CampaignStatusBadge status={c.status} /></div></div>
        {!!c.total_budget && <div style={card}><div style={label}>Ngân sách</div><div style={{ fontWeight: 700, color: 'var(--blue)', marginTop: 3 }}>{fmtMoney(c.total_budget)}</div></div>}
        <div style={card}><div style={label}>Số KOC</div><div style={{ fontWeight: 700, fontSize: 20, marginTop: 3 }}>{c.koc_count || 0}</div></div>
      </div>
      {c.start_date && <p style={{ fontSize: 12, color: 'var(--fg2)' }}>Thời gian: {c.start_date}{c.end_date ? ` → ${c.end_date}` : ''}</p>}
      <CampaignMembers campaignId={id} />
      <div style={{ fontSize: 11, fontWeight: 700, textTransform: 'uppercase', color: 'var(--fg3)', margin: '14px 0 8px' }}>📄 Hợp đồng &amp; BBNT</div>
      <DocumentsPanel campaignId={id} />
    </Modal>
  );
}

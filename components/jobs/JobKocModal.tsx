'use client';

import ProfileLink from '@/components/ProfileLink';
import { useState } from 'react';
import { useCrm } from '@/components/CrmProvider';
import { RatingTag, useRatings } from '@/components/koc/Rating';
import Modal from '@/components/Modal';
import { errorText, send } from '@/lib/api-client';
import { fmtMoney, shortLink } from '@/lib/format';
import { JOB_KOC_STATUS, type Job, type JobMember } from '@/lib/jobs';
import type { Koc } from '@/lib/types';
import { useApi } from '@/lib/use-api';

const line = { display: 'flex', alignItems: 'center', gap: 8, padding: '8px 0', borderBottom: '1px solid var(--border)', fontSize: 13 };

export default function JobKocModal({ job, onSaved }: { job: Job; onSaved: () => void }) {
  const { toast, reloadCampaigns } = useCrm();
  const [version, setVersion] = useState(0);
  const [search, setSearch] = useState('');
  const members = useApi<JobMember[]>(`/jobs/${job.id}/koc`, version);
  const found = useApi<{ rows: Koc[] }>(search.trim().length >= 2 ? `/koc?search=${encodeURIComponent(search.trim())}` : '', version);
  const ratings = useRatings();
  const has = new Set(members.data?.map((m) => m.koc.id));

  async function change(method: 'POST' | 'DELETE', body: Record<string, unknown>, msg: string) {
    try {
      await send(method, `/jobs/${job.id}/koc`, body);
      toast(msg, 'green');
      setVersion((v) => v + 1);
      onSaved();
      if (job.campaign_id) reloadCampaigns();
    } catch (e) {
      toast(errorText(e), 'red');
    }
  }

  const accepted = members.data?.filter((m) => m.status === 'accepted' || m.status === 'done').length || 0;

  return (
    <Modal title={job.title}>
      <div style={{ fontSize: 13, color: 'var(--fg2)', marginBottom: 12 }}>
        {[job.campaign?.name, job.fee ? `${fmtMoney(job.fee)}/KOC` : null, job.deadline && `Hạn ${job.deadline}`, `Đã nhận ${accepted}${job.slots ? `/${job.slots}` : ''}`].filter(Boolean).join(' · ')}
        {job.description && <div style={{ marginTop: 6, whiteSpace: 'pre-wrap' }}>{job.description}</div>}
      </div>
      <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="➕ Thêm KOC: gõ tên, link, SĐT..." style={{ width: '100%' }} />
      {found.data?.rows.slice(0, 8).map((k) => (
        <div key={k.id} style={line}>
          <span style={{ flex: 1 }}>{k.name}<RatingTag rating={ratings.get(k.id)} /> <span style={{ color: 'var(--fg3)', fontSize: 11 }}>{shortLink(k.platform_link)}</span></span>
          {has.has(k.id) ? <span style={{ fontSize: 11, color: 'var(--fg3)' }}>đã có</span>
            : <button className="btn btn-ghost btn-sm" onClick={() => change('POST', { koc_id: k.id, status: 'invited' }, `✅ Đã thêm ${k.name}`)}>Mời</button>}
        </div>
      ))}
      <div style={{ fontWeight: 700, margin: '14px 0 4px' }}>KOC trong job ({members.data?.length || 0})</div>
      {members.error && <div style={{ color: 'var(--red)' }}>{members.error}</div>}
      {members.data?.map(({ koc, status }) => (
        <div key={koc.id} style={line}>
          <div style={{ flex: 1, minWidth: 0 }}>
            <strong>{koc.name}</strong><RatingTag rating={ratings.get(koc.id)} />
            <div style={{ fontSize: 11, color: 'var(--fg3)', overflowWrap: 'anywhere' }}><ProfileLink url={koc.platform_link} />{koc.phone && ` · ${koc.phone}`}</div>
          </div>
          <select value={status} style={{ width: 140 }} onChange={(e) => change('POST', { koc_id: koc.id, status: e.target.value }, '✅ Đã cập nhật ' + koc.name)}>
            {Object.entries(JOB_KOC_STATUS).map(([v, label]) => <option key={v} value={v}>{label}</option>)}
          </select>
          <button className="btn btn-ghost btn-sm" title="Gỡ khỏi job" onClick={() => change('DELETE', { koc_id: koc.id }, '🗑️ Đã gỡ ' + koc.name)}>✕</button>
        </div>
      ))}
    </Modal>
  );
}

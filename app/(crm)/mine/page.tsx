'use client';

import Link from 'next/link';
import { CampaignStatusBadge } from '@/components/badges';
import { useCrm } from '@/components/CrmProvider';
import CampaignDetailModal from '@/components/campaigns/CampaignDetailModal';
import ProfileLink from '@/components/ProfileLink';
import { JOB_STATUS, type Job } from '@/lib/jobs';
import { useApi } from '@/lib/use-api';

interface Work {
  campaigns: { id: string; name: string; status: string; end_date: string | null }[];
  jobs: { id: string; title: string; status: Job['status']; deadline: string | null }[];
  quotes: { id: string; name: string; platform_link: string | null; quote_status: string | null }[];
  quoteTotal: number;
}

const panel = { background: 'var(--bg-alt)', border: '1px solid var(--border)', borderRadius: 12, padding: 18 };
const row = { display: 'flex', justifyContent: 'space-between', gap: 10, padding: '7px 0', borderBottom: '1px solid var(--border)', fontSize: 13 };
const empty = <div style={{ color: 'var(--fg3)', fontSize: 13 }}>Chưa được giao việc nào.</div>;

export default function MinePage() {
  const { openModal, kocVersion } = useCrm();
  const { data, error } = useApi<Work>('/mine', kocVersion);
  return (
    <>
      <div className="page-header"><h1>Việc của tôi</h1><p>{error || (data ? 'Campaign, job và KOC chờ báo giá được giao cho bạn' : '⏳ Đang tải...')}</p></div>
      {data && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(280px,1fr))', gap: 16, padding: '0 24px 24px', alignItems: 'start' }}>
          <div style={panel}>
            <div style={{ fontWeight: 700, marginBottom: 8 }}>🤝 Campaign ({data.campaigns.length})</div>
            {data.campaigns.map((c) => (
              <div key={c.id} style={row}>
                <button style={{ background: 'none', border: 0, color: 'var(--org)', cursor: 'pointer', padding: 0, textAlign: 'left' }} onClick={() => openModal(<CampaignDetailModal key={c.id} id={c.id} />)}>{c.name}</button>
                <CampaignStatusBadge status={c.status} />
              </div>
            ))}
            {!data.campaigns.length && empty}
          </div>
          <div style={panel}>
            <div style={{ fontWeight: 700, marginBottom: 8 }}>💼 Job ({data.jobs.length})</div>
            {data.jobs.map((j) => <div key={j.id} style={row}><Link href="/jobs" style={{ color: 'var(--org)' }}>{j.title}</Link><span style={{ whiteSpace: 'nowrap', fontSize: 12 }}>{JOB_STATUS[j.status]}{j.deadline && ` · ${j.deadline}`}</span></div>)}
            {!data.jobs.length && empty}
          </div>
          <div style={panel}>
            <div style={{ fontWeight: 700, marginBottom: 8 }}>💬 Chờ báo giá ({data.quoteTotal})</div>
            {data.quotes.map((k) => <div key={k.id} style={row}><Link href={`/koc/${k.id}`} style={{ color: 'var(--org)' }}>{k.name}</Link><span style={{ fontSize: 11 }}><ProfileLink url={k.platform_link} /></span></div>)}
            {!data.quotes.length && empty}
          </div>
        </div>
      )}
    </>
  );
}

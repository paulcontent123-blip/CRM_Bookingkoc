'use client';

import ProfileLink from '@/components/ProfileLink';
import { useEffect, useState } from 'react';
import { KocStatusBadge } from '@/components/badges';
import { useCrm } from '@/components/CrmProvider';
import { errorText, send, api } from '@/lib/api-client';
import { fmtMoney } from '@/lib/format';
import { STAGES } from '@/lib/stages';
import type { CampaignMember, Koc } from '@/lib/types';
import { useApi } from '@/lib/use-api';

const line = { display: 'flex', alignItems: 'center', gap: 8, padding: '7px 0', borderBottom: '1px solid var(--border)', fontSize: 13 };
const heading = { fontSize: 11, fontWeight: 700, textTransform: 'uppercase' as const, color: 'var(--fg3)', margin: '14px 0 6px' };

function Name({ name, link }: { name: string; link?: string | null }) {
  return (
    <div style={{ flex: 1, minWidth: 0 }}>
      <div style={{ fontWeight: 600 }}>{name}</div>
      <div style={{ fontSize: 11, color: 'var(--fg3)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}><ProfileLink url={link} /></div>
    </div>
  );
}

export default function CampaignMembers({ campaignId }: { campaignId: string }) {
  const { reloadCampaigns, kocChanged, kocVersion, toast } = useCrm();
  const members = useApi<CampaignMember[]>(`/campaigns/${campaignId}/koc`, kocVersion);
  const [search, setSearch] = useState('');
  const [found, setFound] = useState<Koc[]>([]);
  const [casts, setCasts] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const assigned = new Set(members.data?.map((m) => m.koc.id));

  useEffect(() => {
    const q = search.trim();
    if (q.length < 2) { setFound([]); return; }
    let cancelled = false;
    const t = setTimeout(() => {
      api<{ rows: Koc[] }>(`/koc?search=${encodeURIComponent(q)}`)
        .then((d) => { if (!cancelled) setFound(d.rows.slice(0, 8)); })
        .catch((e) => { if (!cancelled) toast(errorText(e), 'red'); });
    }, 300);
    return () => { cancelled = true; clearTimeout(t); };
  }, [search, toast]);

  async function change(method: 'POST' | 'DELETE', body: object, message: string) {
    setBusy(true);
    try {
      if (method === 'POST') await send('POST', `/campaigns/${campaignId}/koc`, body);
      else await api(`/campaigns/${campaignId}/koc`, { method, body: JSON.stringify(body) });
      toast(message, 'green');
      kocChanged();
      await reloadCampaigns();
    } catch (e) {
      toast(errorText(e), 'red');
    }
    setBusy(false);
  }

  async function setStage(kocId: string, status: string) {
    try {
      await send('PATCH', `/campaigns/${campaignId}/koc`, { koc_id: kocId, status });
      kocChanged();
    } catch (e) {
      toast(errorText(e), 'red');
    }
  }

  return (
    <>
      <div style={heading}>➕ Thêm KOC vào campaign</div>
      <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Gõ ít nhất 2 ký tự: tên, link, SĐT..." />
      {found.map((k) => {
        const cast = casts[k.id] ?? (k.fee_type ? '' : String(k.cast_tt || ''));
        return (
          <div key={k.id} style={line}>
            <Name name={k.name} link={k.platform_link} />
            <input type="number" min={0} placeholder="Cast" value={cast} style={{ width: 120 }} onChange={(e) => setCasts((c) => ({ ...c, [k.id]: e.target.value }))} />
            <button
              className="btn btn-primary btn-xs"
              disabled={busy || assigned.has(k.id)}
              onClick={() => change('POST', { koc_id: k.id, cast_amount: cast ? Math.max(0, parseInt(cast)) : null }, `✅ Đã thêm ${k.name}`)}
            >
              {assigned.has(k.id) ? 'Đã có' : 'Thêm'}
            </button>
          </div>
        );
      })}

      <div style={heading}>👥 KOC trong campaign ({members.data?.length ?? '…'})</div>
      {members.error && <div style={{ color: 'var(--red)', fontSize: 13 }}>{members.error}</div>}
      {members.data?.length === 0 && <div style={{ color: 'var(--fg3)', fontSize: 13 }}>Chưa có KOC nào.</div>}
      {members.data?.map(({ koc, cast_amount, status }) => (
        <div key={koc.id} style={line}>
          <Name name={koc.name} link={koc.platform_link} />
          {koc.status === 'blacklisted' && <KocStatusBadge status={koc.status} />}
          <select aria-label={'Tiến độ ' + koc.name} value={status || 'pending'} style={{ width: 140 }} onChange={(e) => setStage(koc.id, e.target.value)}>
            {STAGES.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
          </select>
          <span style={{ width: 70, textAlign: 'right', color: 'var(--green)' }}>{fmtMoney(cast_amount) || '—'}</span>
          <button
            className="btn btn-ghost btn-xs"
            title="Gỡ khỏi campaign"
            disabled={busy}
            onClick={() => confirm(`Gỡ ${koc.name} khỏi campaign?`) && change('DELETE', { koc_id: koc.id }, `Đã gỡ ${koc.name}`)}
          >
            ✕
          </button>
        </div>
      ))}
    </>
  );
}

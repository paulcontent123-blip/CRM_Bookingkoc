'use client';

import ProfileLink from '@/components/ProfileLink';
import { useEffect, useState } from 'react';
import { KocStatusBadge } from '@/components/badges';
import { useCrm } from '@/components/CrmProvider';
import { errorText, send, api } from '@/lib/api-client';
import { fmtFollowers, fmtMoney, zeroMoney } from '@/lib/format';
import { debtOf } from '@/lib/tracking';
import MemberTracking from './MemberTracking';
import SuggestKoc from './SuggestKoc';
import { RatingTag, useRatings, type KocRating } from '@/components/koc/Rating';
import { STAGES } from '@/lib/stages';
import { workLabel } from '@/lib/work';
import type { CampaignMember, Koc } from '@/lib/types';
import { useApi } from '@/lib/use-api';

const line = { display: 'flex', alignItems: 'center', gap: 8, padding: '7px 0', borderBottom: '1px solid var(--border)', fontSize: 13 };
const heading = { fontSize: 11, fontWeight: 700, textTransform: 'uppercase' as const, color: 'var(--fg3)', margin: '14px 0 6px' };

function Name({ name, link, rating }: { name: string; link?: string | null; rating?: KocRating }) {
  return (
    <div style={{ flex: 1, minWidth: 0 }}>
      <div style={{ fontWeight: 600 }}>{name}<RatingTag rating={rating} /></div>
      <div style={{ fontSize: 11, color: 'var(--fg3)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}><ProfileLink url={link} /></div>
    </div>
  );
}

export default function CampaignMembers({ campaignId, addOnly }: { campaignId: string; addOnly?: boolean }) {
  const { reloadCampaigns, kocChanged, kocVersion, toast } = useCrm();
  const members = useApi<CampaignMember[]>(`/campaigns/${campaignId}/koc`, kocVersion);
  const [search, setSearch] = useState('');
  const [found, setFound] = useState<Koc[]>([]);
  const [casts, setCasts] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const [open, setOpen] = useState('');
  const ratings = useRatings();
  const { campaigns } = useCrm();
  const budget = campaigns.find((c) => c.id === campaignId)?.total_budget || 0;
  const sum = (f: (m: CampaignMember) => number) => members.data?.reduce((s, m) => s + f(m), 0) || 0;
  const totalCast = sum((m) => m.cast_amount || 0);
  const totalViews = sum((m) => m.views || 0);
  const totalDebt = sum(debtOf);
  // Chi phí/1.000 view chỉ tính trên KOC đã có cả cast và view.
  const measured = sum((m) => (m.views && m.cast_amount ? m.views : 0));
  const cpm = measured ? Math.round((sum((m) => (m.views && m.cast_amount ? m.cast_amount : 0)) / measured) * 1000) : 0;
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
        const cast = casts[k.id] ?? (k.fee_type ? '' : String(k.cast_tt || k.cast_hd || ''));
        return (
          <div key={k.id} style={line}>
            <Name name={k.name} link={k.platform_link} rating={ratings.get(k.id)} />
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

      <SuggestKoc campaignId={campaignId} busy={busy} onAdd={(k, cast) => change('POST', { koc_id: k.id, cast_amount: cast }, `✅ Đã thêm ${k.name}`)} />

      {!addOnly && <>
      <div style={heading}>👥 KOC trong campaign ({members.data?.length ?? '…'})</div>
      {(totalCast > 0 || totalViews > 0) && (
        <div style={{ fontSize: 12, color: 'var(--fg2)', background: 'var(--bg)', borderRadius: 8, padding: '8px 10px', marginBottom: 6 }}>
          Cast: <strong>{fmtMoney(totalCast) || zeroMoney()}</strong>{budget > 0 && ` / ngân sách ${fmtMoney(budget)}`} · Còn nợ: <strong>{fmtMoney(totalDebt) || zeroMoney()}</strong> · View: <strong>{fmtFollowers(totalViews) || '0'}</strong>{cpm > 0 && <> · {fmtMoney(cpm)} / 1.000 view</>}
          {budget > 0 && totalCast > budget && <div style={{ color: 'var(--red)', fontWeight: 700 }}>⚠️ Vượt ngân sách {fmtMoney(totalCast - budget)}</div>}
        </div>
      )}
      {members.error && <div style={{ color: 'var(--red)', fontSize: 13 }}>{members.error}</div>}
      {members.data?.length === 0 && <div style={{ color: 'var(--fg3)', fontSize: 13 }}>Chưa có KOC nào.</div>}
      {members.data?.map((m) => {
        const { koc, cast_amount, status } = m;
        return (
        <div key={koc.id}>
        <div style={line}>
          <Name name={koc.name} link={koc.platform_link} rating={ratings.get(koc.id)} />
          {koc.status === 'blacklisted' && <KocStatusBadge status={koc.status} />}
          {(m.videos > 1 || m.rounds > 1) && <span style={{ fontSize: 11, color: 'var(--fg3)', whiteSpace: 'nowrap' }}>{workLabel(m.videos, m.rounds)}</span>}
          <select aria-label={'Tiến độ ' + koc.name} value={status || 'pending'} style={{ width: 140 }} onChange={(e) => setStage(koc.id, e.target.value)}>
            {STAGES.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
          </select>
          <span style={{ width: 70, textAlign: 'right', color: 'var(--green)' }}>{fmtMoney(cast_amount) || '—'}</span>
          <button className="btn btn-ghost btn-xs" title="Kết quả & thanh toán" aria-expanded={open === koc.id} onClick={() => setOpen((o) => (o === koc.id ? '' : koc.id))}>📊</button>
          <button
            className="btn btn-ghost btn-xs"
            title="Gỡ khỏi campaign"
            disabled={busy}
            onClick={() => confirm(`Gỡ ${koc.name} khỏi campaign?${m.advance || m.paid || m.views ? '\nSố liệu thanh toán và kết quả air của KOC này trong campaign cũng bị xóa.' : ''}`) && change('DELETE', { koc_id: koc.id }, `Đã gỡ ${koc.name}`)}
          >
            ✕
          </button>
        </div>
        {open === koc.id && <MemberTracking campaignId={campaignId} kocId={koc.id} data={m} onSaved={kocChanged} />}
        </div>
        );
      })}
      </>}
    </>
  );
}

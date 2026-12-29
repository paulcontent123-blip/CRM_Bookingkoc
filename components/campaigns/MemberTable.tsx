'use client';

import Link from 'next/link';
import { useCrm } from '@/components/CrmProvider';
import ProfileLink from '@/components/ProfileLink';
import { api, errorText, send } from '@/lib/api-client';
import { fmtMoney, zeroMoney } from '@/lib/format';
import { STAGES } from '@/lib/stages';
import { debtOf } from '@/lib/tracking';
import type { CampaignMember } from '@/lib/types';

type Field = 'videos' | 'rounds' | 'cast_amount' | 'advance' | 'paid' | 'pay_due' | 'video_url' | 'air_date' | 'views' | 'likes' | 'comments';
const COLUMNS: { key: Field; label: string; type: string; width: number; money?: boolean }[] = [
  { key: 'rounds', label: 'Số đợt', type: 'number', width: 70 },
  { key: 'videos', label: 'Số video', type: 'number', width: 70 },
  { key: 'cast_amount', label: 'Cast', type: 'number', width: 110, money: true },
  { key: 'advance', label: 'Tạm ứng', type: 'number', width: 110, money: true },
  { key: 'paid', label: 'Trả thêm', type: 'number', width: 110, money: true },
  { key: 'pay_due', label: 'Hạn trả', type: 'date', width: 135, money: true },
  { key: 'video_url', label: 'Link video', type: 'url', width: 190 },
  { key: 'air_date', label: 'Ngày air', type: 'date', width: 135 },
  { key: 'views', label: 'View', type: 'number', width: 95 },
  { key: 'likes', label: 'Like', type: 'number', width: 85 },
  { key: 'comments', label: 'Bình luận', type: 'number', width: 85 },
];

/** Bảng KOC của campaign, sửa ngay trên dòng; rời khỏi ô là lưu. Cột tiền chỉ admin sửa được. */
export default function MemberTable({ campaignId, members }: { campaignId: string; members: CampaignMember[] }) {
  const { user, toast, kocChanged, reloadCampaigns } = useCrm();
  const admin = user?.role === 'admin';

  async function patch(kocId: string, body: Record<string, unknown>, path = 'tracking') {
    try {
      await send('PATCH', `/campaigns/${campaignId}/${path}`, { koc_id: kocId, ...body });
      toast('✅ Đã lưu', 'green');
    } catch (e) {
      toast(errorText(e), 'red');
    }
    kocChanged();
  }

  function saveCell(m: CampaignMember, key: Field, type: string, raw: string) {
    const value = raw.trim();
    if (value === String(m[key] ?? '')) return;
    if (key === 'video_url' && value && !/^https?:\/\//i.test(value)) return toast('⚠️ Link video cần bắt đầu bằng https://', 'red');
    const count = key === 'videos' || key === 'rounds'; // ít nhất là 1
    patch(m.koc.id, { [key]: count ? Math.max(1, parseInt(value) || 1) : !value ? null : type === 'number' ? Math.max(0, parseInt(value)) : value });
  }

  async function remove(m: CampaignMember) {
    if (!window.confirm(`Gỡ ${m.koc.name} khỏi campaign?${m.advance || m.paid || m.views ? '\nSố liệu thanh toán và kết quả air của KOC này trong campaign cũng bị xóa.' : ''}`)) return;
    try {
      await api(`/campaigns/${campaignId}/koc`, { method: 'DELETE', body: JSON.stringify({ koc_id: m.koc.id }) });
      kocChanged();
      await reloadCampaigns();
    } catch (e) {
      toast(errorText(e), 'red');
    }
  }

  if (!members.length) return <p style={{ color: 'var(--fg3)' }}>Chưa có KOC nào.</p>;
  return (
    <div className="table-wrap" style={{ overflowX: 'auto' }}>
      <table>
        <thead><tr><th style={{ minWidth: 170 }}>KOC</th><th>Tiến độ</th>{COLUMNS.map((c) => <th key={c.key}>{c.label}</th>)}<th>Còn nợ</th><th></th></tr></thead>
        <tbody>
          {members.map((m) => (
            <tr key={m.koc.id}>
              <td>
                <Link href={`/koc/${m.koc.id}`} style={{ fontWeight: 600, color: 'inherit' }}>{m.koc.name}</Link>
                <div style={{ fontSize: 11 }}><ProfileLink url={m.koc.platform_link} /></div>
              </td>
              <td>
                <select aria-label={'Tiến độ ' + m.koc.name} value={m.status || 'pending'} style={{ width: 140 }} onChange={(e) => patch(m.koc.id, { status: e.target.value }, 'koc')}>
                  {STAGES.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
                </select>
              </td>
              {COLUMNS.map((c) => (
                <td key={c.key}>
                  <input key={String(m[c.key] ?? '')} aria-label={`${c.label} ${m.koc.name}`} type={c.type} min={0} style={{ width: c.width }} disabled={c.money && !admin} defaultValue={m[c.key] ?? ''} onBlur={(e) => saveCell(m, c.key, c.type, e.target.value)} />
                </td>
              ))}
              <td className="mono" style={{ whiteSpace: 'nowrap' }}>{fmtMoney(debtOf(m)) || zeroMoney()}</td>
              <td><button className="btn btn-ghost btn-xs" title="Gỡ khỏi campaign" onClick={() => remove(m)}>✕</button></td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

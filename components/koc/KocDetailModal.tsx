'use client';

import { fmtQuote } from '@/lib/fee';
import Link from 'next/link';
import { useState } from 'react';
import { KocStatusBadge, KocTypeBadge } from '@/components/badges';
import { useCrm } from '@/components/CrmProvider';
import Modal from '@/components/Modal';
import PlatformIcon from '@/components/PlatformIcon';
import { fmtFollowers, fmtMoney, initials, safeUrl, shortLink } from '@/lib/format';
import { errorText, send } from '@/lib/api-client';
import type { Koc } from '@/lib/types';
import { useApi } from '@/lib/use-api';
import DocumentsPanel from '@/components/documents/DocumentsPanel';
import IdentityPanel from './IdentityPanel';
import BankRows from '@/components/koc/BankRows';
import { bankOf } from '@/lib/bank';
import KocShowcases from '@/components/showcase/KocShowcases';
import { KocArticles } from '@/components/showcase/Articles';
import KocCampaignsModal from './KocCampaignsModal';
import KocFormModal from './KocFormModal';

const box = { background: 'var(--bg)', borderRadius: 8, padding: '6px 12px', marginBottom: 12 };
const caption = { fontSize: 11, fontWeight: 700, textTransform: 'uppercase' as const, color: 'var(--fg3)', letterSpacing: '.05em' };

function InfoRow({ label, value, mono }: { label: string; value?: React.ReactNode; mono?: boolean }) {
  if (!value) return null;
  return (
    <div className="info-row">
      <span>{label}</span>
      <strong style={mono ? { fontFamily: 'monospace', fontSize: 12 } : undefined}>{value}</strong>
    </div>
  );
}

function PaymentForm({ koc }: { koc: Koc }) {
  const { kocChanged, toast } = useCrm();
  const [busy, setBusy] = useState(false);
  // Điền sẵn phần đã tách được; không tách được số thì giữ nguyên chữ gốc để không mất thông tin.
  const parsed = bankOf(koc);
  const whole = !parsed.account;
  const [bank, setBank] = useState(whole ? koc.bank_account ?? koc.bank_info ?? '' : parsed.account);
  const [holder, setHolder] = useState(whole ? koc.bank_holder ?? '' : parsed.holder);
  const [branch, setBranch] = useState(whole ? koc.bank_branch ?? '' : [parsed.bank, parsed.branch && `CN ${parsed.branch}`].filter(Boolean).join(' – '));
  const [taxId, setTaxId] = useState(koc.tax_id ?? '');

  async function save() {
    setBusy(true);
    try {
      await send('PATCH', `/koc/${koc.id}/payment`, { bank_account: bank, bank_holder: holder, bank_branch: branch, tax_id: taxId });
      toast(`✅ Đã lưu thông tin thanh toán – ${koc.name}`, 'green');
      kocChanged();
    } catch (e) {
      toast(errorText(e), 'red');
    }
    setBusy(false);
  }

  const fields: [string, string, (v: string) => void, string][] = [
    ['Số tài khoản ngân hàng', bank, setBank, 'VD: 0123456789'],
    ['Tên chủ tài khoản', holder, setHolder, 'VD: NGUYEN VAN A'],
    ['Ngân hàng', branch, setBranch, 'VD: Vietcombank, Techcombank...'],
    ['MST / CCCD (chỉ để xác thực HĐ)', taxId, setTaxId, 'MST cá nhân (không lưu CCCD)'],
  ];

  return (
    <div style={{ ...box, padding: '10px 12px', marginBottom: 10 }}>
      <div style={{ ...caption, marginBottom: 8 }}>🏦 Cập nhật thông tin thanh toán</div>
      <div className="form-grid" style={{ gap: 8, marginBottom: 8 }}>
        {fields.map(([label, value, setter, placeholder]) => (
          <div key={label}>
            <label style={{ fontSize: 11, color: 'var(--fg2)' }}>{label}</label>
            <input value={value} placeholder={placeholder} style={{ marginTop: 3 }} onChange={(e) => setter(e.target.value)} />
          </div>
        ))}
      </div>
      <button className="btn btn-primary btn-sm" style={{ width: '100%', justifyContent: 'center' }} disabled={busy} onClick={save}>💾 Lưu thông tin thanh toán</button>
    </div>
  );
}

export default function KocDetailModal({ id }: { id: string }) {
  const { openModal, closeModal, toast, kocVersion, kocChanged, user } = useCrm();
  const { data: k, error } = useApi<Koc>(`/koc/${id}`, kocVersion);
  if (!k) return <Modal title="KOC">{error || '⏳ Đang tải...'}</Modal>;
  const blacklisted = k.status === 'blacklisted';
  const sources = [k.source_sheets].flat().filter(Boolean).join(', ');
  const channels = k.channels || [];

  async function toggleBlacklist() {
    try {
      await send('PATCH', `/koc/${id}`, { status: blacklisted ? 'active' : 'blacklisted' });
      toast(`${blacklisted ? '✅ Đã bỏ blacklist: ' : '🚫 Đã blacklist: '}${k!.name}`);
      kocChanged();
      closeModal();
    } catch (e) {
      toast(errorText(e), 'red');
    }
  }

  async function remove() {
    const n = k!.total_campaigns || 0;
    const warn = n ? `\nKOC đang thuộc ${n} campaign, các liên kết này cũng bị xóa.` : '';
    if (!window.confirm(`XÓA VĨNH VIỄN KOC "${k!.name}"?${warn}\nKhông thể hoàn tác.`)) return;
    try {
      await send('DELETE', '/koc/' + id);
      toast('🗑️ Đã xóa ' + k!.name, 'green');
      kocChanged();
      closeModal();
    } catch (e) {
      toast(errorText(e), 'red');
    }
  }

  const stat = { background: 'var(--bg-alt)', padding: 12, textAlign: 'center' as const };
  const statLabel = { fontSize: 10, color: 'var(--fg3)' };
  const headerLink = { color: 'rgba(255,255,255,.8)', fontSize: 12, display: 'flex', alignItems: 'center', gap: 4, marginTop: 3 };

  return (
    <Modal
      title=""
      footer={
        <>
          <Link className="btn btn-ghost btn-sm" href={`/koc/${id}`} style={{ textDecoration: 'none' }} onClick={closeModal}>👤 Trang hồ sơ</Link>
          <button className="btn btn-ghost btn-sm" onClick={() => openModal(<KocFormModal key={`edit-${id}`} koc={k} />)}>✏️ Sửa</button>
          <button className={`btn btn-sm ${blacklisted ? 'btn-ghost' : 'btn-danger'}`} onClick={toggleBlacklist}>{blacklisted ? '✅ Bỏ Blacklist' : '🚫 Blacklist'}</button>
          {user?.role === 'admin' && <button className="btn btn-danger btn-sm" onClick={remove}>🗑️ Xóa</button>}
        </>
      }
    >
      <div style={{ margin: '-20px -24px 16px', background: 'linear-gradient(135deg,var(--org) 0%,#8B1A00 100%)', padding: 24 }}>
        <div style={{ display: 'flex', alignItems: 'flex-start', gap: 14 }}>
          <div style={{ width: 52, height: 52, borderRadius: '50%', background: 'rgba(255,255,255,.2)', border: '3px solid rgba(255,255,255,.4)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 20, fontWeight: 800, color: '#fff', flexShrink: 0 }}>{initials(k.name)}</div>
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ fontSize: 18, fontWeight: 800, color: '#fff' }}>{k.name}</div>
            {channels.length > 0
              ? channels.map((c, i) => (
                  <a key={i} href={safeUrl(c.link)} target="_blank" rel="noreferrer" style={headerLink}><PlatformIcon platform={c.platform} /> {c.handle || c.link}</a>
                ))
              : k.platform_link && !k.platform_link.includes('placeholder.vea') && (
                  <a href={safeUrl(k.platform_link)} target="_blank" rel="noreferrer" style={headerLink}><PlatformIcon platform={k.platform_type} /> {k.platform_link}</a>
                )}
            <div style={{ display: 'flex', gap: 6, marginTop: 8, flexWrap: 'wrap' }}>
              <KocStatusBadge status={k.status} />
              <KocTypeBadge type={k.koc_type} />
              {k.category && <span className="badge" style={{ background: 'rgba(255,255,255,.2)', color: '#fff' }}>{k.category}</span>}
            </div>
          </div>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3,1fr)', gap: 1, background: 'var(--border)', margin: '-1px 0 14px' }}>
        <div style={stat}><div style={{ fontSize: 20, fontWeight: 800, color: 'var(--org)' }}>{fmtFollowers(k.followers) || '—'}</div><div style={statLabel}>Followers</div></div>
        <div style={stat}><div style={{ fontSize: 18, fontWeight: 800, color: 'var(--green)' }}>{fmtQuote(k) || '—'}</div><div style={statLabel}>Cast báo giá</div></div>
        <div style={{ ...stat, cursor: 'pointer' }} title="Xem danh sách campaigns" onClick={() => openModal(<KocCampaignsModal id={id} />)}>
          <div style={{ fontSize: 20, fontWeight: 800, color: 'var(--org)', textDecoration: 'underline dotted' }}>{k.total_campaigns || 0}</div>
          <div style={statLabel}>Campaigns 📋</div>
        </div>
      </div>

      {channels.length > 0 && (
        <div style={box}>
          <div style={{ ...caption, padding: '4px 0 6px' }}>📡 Kênh ({channels.length})</div>
          {channels.map((c, i) => {
            const tt = fmtMoney(c.cast_tt);
            const hd = fmtMoney(c.cast_hd);
            return (
              <div key={i} className="ch-row">
                <span style={{ fontSize: 16, flexShrink: 0 }}><PlatformIcon platform={c.platform} /></span>
                <div style={{ flex: 1, minWidth: 0 }}>
                  {c.link && !c.link.includes('placeholder')
                    ? <a href={safeUrl(c.link)} target="_blank" rel="noreferrer" style={{ color: 'var(--org)', fontSize: 11, marginLeft: 4 }}>{c.handle || shortLink(c.link)}</a>
                    : <span style={{ fontSize: 11, color: 'var(--fg3)' }}>{c.handle || '—'}</span>}
                </div>
                <div style={{ textAlign: 'right', flexShrink: 0 }}>
                  <div style={{ fontSize: 12, color: 'var(--fg2)' }}>👥 {fmtFollowers(c.followers) || '—'}</div>
                  <div style={{ fontSize: 12, color: 'var(--green)' }}>
                    💰 {hd || tt || '—'}
                    {hd && tt && tt !== hd && <span style={{ color: 'var(--fg3)', fontSize: 11 }}> (báo giá: {tt})</span>}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <div style={box}>
        <InfoRow label="💵 Phí hợp đồng" value={fmtMoney(k.cast_hd)} />
        <InfoRow label="📍 Khu vực" value={k.region} />
        <InfoRow label="📞 Liên hệ" value={k.phone || k.contact} />
        <InfoRow label="✉️ Email" value={k.email} />
        {k.koc_type === 'seeding' && <InfoRow label="📍 Tỉnh/Thành" value={k.tinh_thanh} />}
        {k.koc_type === 'foreign' && <InfoRow label="✈️ Lịch bay" value={k.flight_schedule} />}
        {k.koc_type === 'historical' && <InfoRow label="📜 Campaign" value={k.campaign_name} />}
        {k.koc_type === 'freecast' && <InfoRow label="💜 Hình thức" value="Freecast Affiliate – nhận mẫu, hoa hồng theo đơn hàng" />}
        <BankRows koc={k} />
      </div>
      {k.notes && <div style={{ ...box, padding: '10px 12px', fontSize: 12, color: 'var(--fg2)', marginBottom: 10 }}>{k.notes}</div>}
      <IdentityPanel id={id} />
      <KocShowcases id={id} />
      <KocArticles id={id} />
      <PaymentForm koc={k} />
      <div style={{ ...caption, margin: '14px 0 8px' }}>📄 Hợp đồng &amp; BBNT</div>
      <DocumentsPanel kocId={id} />
      <div style={{ marginTop: 4, fontSize: 11, color: 'var(--fg3)', overflowWrap: 'anywhere' }}>Nguồn: {sources || '—'}</div>
    </Modal>
  );
}

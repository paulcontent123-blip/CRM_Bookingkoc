'use client';

import { currencyCode } from '@/lib/market';
import { useState } from 'react';
import { useCrm } from '@/components/CrmProvider';
import Modal from '@/components/Modal';
import { CATEGORIES, PLATFORMS, REGIONS, SPECIAL_TYPES } from '@/lib/constants';
import { api, errorText, send } from '@/lib/api-client';
import { FEE_TYPE_LABELS, FEE_TYPES } from '@/lib/fee';
import { normalizePlatformUrl, parseFollowers } from '@/lib/format';
import type { Channel, Koc } from '@/lib/types';

interface Row { key: number; platform: string; link: string; cast_tt: string; cast_hd: string; origin?: Channel }

const toRow = (c: Channel, key: number): Row => ({ key, platform: c.platform || 'tiktok', link: c.link || c.handle || '', cast_tt: String(c.cast_tt || ''), cast_hd: String(c.cast_hd || ''), origin: c });
const emptyRow = (key: number): Row => ({ key, platform: 'tiktok', link: '', cast_tt: '', cast_hd: '' });

/** Giữ lại giá trị cũ không có trong danh sách để lưu không làm mất dữ liệu. */
const withCurrent = (options: string[], current: string) => (current && !options.includes(current) ? [current, ...options] : options);

/** Có koc là sửa, không có là thêm mới. */
export default function KocFormModal({ koc }: { koc?: Koc }) {
  const { kocChanged, closeModal, openModal, toast } = useCrm();
  const [busy, setBusy] = useState(false);
  const isEdit = Boolean(koc);

  const [form, setForm] = useState(() => ({
    name: koc?.name || '',
    koc_type: koc && SPECIAL_TYPES.includes(koc.koc_type || '') ? koc.koc_type! : 'influencer',
    region: koc ? koc.region || '' : 'HCM',
    category: koc?.category || '',
    status: koc?.status || 'active',
    followers: String(koc?.followers || ''),
    phone: koc?.phone || '',
    bank_info: koc?.bank_info || '',
    notes: koc?.notes || '',
    fee_type: koc?.fee_type || '',
    fee_from: koc?.fee_type === 'range' ? String(koc.cast_tt || '') : '',
    fee_max: String(koc?.fee_max || ''),
    fee_note: koc?.fee_note || '',
    channel_kind: koc?.channel_kind || '',
  }));
  const [rows, setRows] = useState<Row[]>(() => {
    if (!koc) return [emptyRow(0)];
    const chs = koc.channels?.length ? koc.channels : [{ platform: koc.platform_type || 'tiktok', link: koc.platform_link, cast_tt: koc.cast_tt, cast_hd: koc.cast_hd }];
    // Kênh đầu thiếu giá thì lấy giá ở cột chính, để lưu không xóa mất.
    return chs.map((c, i) => toRow(i ? c : { ...c, cast_tt: c.cast_tt || koc.cast_tt, cast_hd: c.cast_hd || koc.cast_hd }, i));
  });
  const [nextKey, setNextKey] = useState(rows.length);

  const set = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => setForm((f) => ({ ...f, [k]: e.target.value }));
  const setRow = (key: number, patch: Partial<Row>) => setRows((list) => list.map((r) => (r.key === key ? { ...r, ...patch } : r)));
  const reset = () => openModal(<KocFormModal key={Date.now()} />);

  const [dupes, setDupes] = useState<Record<number, string>>({});
  /** Rời ô link: nhận ra nền tảng, điền tên nếu đang trống, báo nếu link đã có. */
  async function onLinkBlur(r: Row) {
    const link = r.link.trim();
    const platform = PLATFORMS.find((p) => link.toLowerCase().includes(`${p}.`));
    if (platform) setRow(r.key, { platform });
    const handle = link.match(/(?:tiktok\.com\/@|threads\.(?:net|com)\/@|instagram\.com\/)([^/?#]+)/i)?.[1];
    if (handle) setForm((f) => (f.name.trim() ? f : { ...f, name: handle }));
    const found = link ? await api<{ name: string }[]>(`/koc/check-link?link=${encodeURIComponent(link)}${koc ? `&exclude=${koc.id}` : ''}`).catch(() => []) : [];
    setDupes((d) => ({ ...d, [r.key]: found.map((x) => x.name).join(', ') }));
  }

  async function save() {
    const name = form.name.trim();
    if (!name) return toast(isEdit ? '⚠️ Cần nhập tên KOC' : '⚠️ Nhập tên KOC', 'red');
    const channels: Channel[] = rows
      .filter((r) => r.link.trim())
      .map((r) => ({ ...r.origin, platform: r.platform, link: normalizePlatformUrl(r.link), cast_tt: parseInt(r.cast_tt) || null, cast_hd: parseInt(r.cast_hd) || null }));
    if (!isEdit && !channels.length) return toast('⚠️ Cần ít nhất 1 kênh có link', 'red');

    const first = channels[0];
    const { fee_type, fee_from, fee_max, fee_note, ...fields } = form;
    const range = fee_type === 'range';
    const from = parseInt(fee_from) || 0;
    const to = parseInt(fee_max) || 0;
    if (range && (!to || to < from)) return toast('⚠️ Khoảng giá: "Đến" phải lớn hơn hoặc bằng "Từ"', 'red');

    const data: Partial<Koc> & { name: string } = {
      ...fields,
      channel_kind: (form.channel_kind || null) as Koc['channel_kind'],
      fee_type: fee_type || null,
      fee_max: range ? to : null,
      fee_note: fee_type === 'deal' ? fee_note.trim() || null : null,
      name,
      followers: parseFollowers(form.followers),
      channels,
      ...(first && { platform_link: first.link, platform_type: first.platform, cast_tt: first.cast_tt, cast_hd: first.cast_hd }),
      ...(range && { cast_tt: from }),
    };
    // Không đổi loại nếu chỉ thuộc nhóm Influencer (booking, historical...).
    if (koc && form.koc_type === 'influencer' && !SPECIAL_TYPES.includes(koc.koc_type || '')) data.koc_type = koc.koc_type;
    if (koc && form.bank_info !== (koc.bank_info || '')) data.bank_account = form.bank_info;

    if (!koc && Object.values(dupes).some(Boolean) && !window.confirm('Link đã có trong hệ thống. Vẫn tạo thêm KOC mới?')) return;

    setBusy(true);
    try {
      if (koc) await send('PATCH', `/koc/${koc.id}`, data);
      else await send('POST', '/koc', data);
      toast(koc ? `✅ Đã lưu ${name}` : `✅ Đã lưu KOC: ${name}`, 'green');
      kocChanged();
      if (koc) closeModal();
      else reset(); // mở form trống để nhập tiếp
    } catch (e) {
      toast(errorText(e), 'red');
      setBusy(false);
    }
  }

  const chStyle = { display: 'flex', alignItems: 'center', gap: 6, marginBottom: 8, background: 'var(--bg-alt)', border: '1px solid var(--border)', borderRadius: 8, padding: '8px 10px', flexWrap: 'wrap' as const };

  return (
    <Modal
      title={koc ? `✏️ Sửa — ${koc.name}` : '➕ Thêm KOC mới'}
      footer={
        <>
          {!isEdit && <button className="btn btn-ghost btn-sm" onClick={reset}>↺ Xóa form</button>}
          <button className="btn btn-ghost btn-sm" onClick={closeModal}>Hủy</button>
          <button className="btn btn-primary btn-sm" disabled={busy} onClick={save}>💾 {isEdit ? 'Lưu' : 'Lưu KOC'}</button>
        </>
      }
    >
      <div className="form-grid">
        <div className="form-group form-full"><label>Tên KOC/KOL *</label><input value={form.name} onChange={set('name')} placeholder="Tên hiển thị trên platform" /></div>
        <div className="form-group"><label>Loại KOC</label>
          <select value={form.koc_type} onChange={set('koc_type')}>
            <option value="influencer">⭐ Influencer</option>
            <option value="seeding">🌿 Seeding</option>
            <option value="freecast">💜 Freecast Affiliate</option>
            <option value="foreign">✈️ Foreign KOC</option>
            <option value="livestream">📡 Livestream</option>
            <option value="model">👑 Hoa hậu/Model</option>
          </select>
        </div>
        <div className="form-group"><label>Dạng kênh</label>
          <select value={form.channel_kind} onChange={set('channel_kind')}>
            <option value="">Tự nhận theo link</option>
            <option value="person">👤 KOC / KOL</option>
            <option value="page">📄 Fanpage</option>
            <option value="group">👥 Group</option>
          </select>
        </div>
        <div className="form-group"><label>Khu vực</label>
          <select value={form.region} onChange={set('region')}>
            {isEdit && <option value="">—</option>}
            {withCurrent(REGIONS, form.region).map((r) => <option key={r} value={r}>{r}</option>)}
          </select>
        </div>
        {isEdit && (
          <div className="form-group"><label>Trạng thái</label>
            <select value={form.status} onChange={set('status')}>
              <option value="active">✅ Active</option>
              <option value="pending">⏳ Pending</option>
              <option value="data_only">📋 Data only</option>
              <option value="blacklisted">🚫 Blacklist</option>
            </select>
          </div>
        )}
        <div className="form-group"><label>Danh mục / Tag</label>
          <select value={form.category} onChange={set('category')}>
            <option value="">— Không phân loại</option>
            {withCurrent(CATEGORIES, form.category).map((c) => <option key={c} value={c}>{c}</option>)}
          </select>
        </div>
        <div className="form-group"><label>Followers (kênh chính)</label><input type="number" value={form.followers} onChange={set('followers')} placeholder="VD: 150000" /></div>
        <div className="form-group"><label>SĐT / Liên hệ</label><input value={form.phone} onChange={set('phone')} placeholder="SĐT hoặc Telegram" /></div>
      </div>

      <div style={{ margin: '10px 0 6px' }}>
        <div style={{ fontSize: 12, fontWeight: 700, color: 'var(--fg2)', textTransform: 'uppercase', marginBottom: 8 }}>
          Kênh &amp; Link — <span style={{ fontWeight: 400, textTransform: 'none' }}>mỗi dòng = 1 kênh</span>
        </div>
        {rows.map((r) => (
          <div key={r.key} style={chStyle}>
            <select value={r.platform} style={{ width: 120 }} onChange={(e) => setRow(r.key, { platform: e.target.value })}>
              {PLATFORMS.map((p) => <option key={p} value={p}>{p}</option>)}
            </select>
            <input value={r.link} placeholder="Link kênh" style={{ flex: 1, minWidth: 140, width: 'auto' }} onChange={(e) => setRow(r.key, { link: e.target.value })} onBlur={() => onLinkBlur(r)} />
            <input type="number" value={r.cast_tt} placeholder="Cast báo giá" style={{ width: 100 }} onChange={(e) => setRow(r.key, { cast_tt: e.target.value })} />
            <input type="number" value={r.cast_hd} placeholder="Phí HĐ" style={{ width: 100 }} onChange={(e) => setRow(r.key, { cast_hd: e.target.value })} />
            <button title="Xóa kênh" style={{ background: 'none', color: 'var(--red)', fontSize: 16, padding: '0 4px' }} onClick={() => setRows((l) => l.filter((x) => x.key !== r.key))}>✕</button>
            {dupes[r.key] && <div style={{ width: '100%', fontSize: 12, color: 'var(--amber)' }}>⚠️ Link này đã có ở KOC: <strong>{dupes[r.key]}</strong></div>}
          </div>
        ))}
        <button className="btn btn-ghost btn-sm" style={{ marginTop: 6 }} onClick={() => { setRows((l) => [...l, emptyRow(nextKey)]); setNextKey((n) => n + 1); }}>➕ Thêm kênh</button>
      </div>

      <div className="form-grid" style={{ marginTop: 10 }}>
        <div className="form-group"><label>Hình thức phí (cast báo giá)</label>
          <select value={form.fee_type} onChange={set('fee_type')}>
            <option value="">Số tiền cụ thể (nhập ở kênh)</option>
            {FEE_TYPES.map((t) => <option key={t} value={t}>{FEE_TYPE_LABELS[t]}</option>)}
          </select>
        </div>
        {form.fee_type === 'range' && <>
          <div className="form-group"><label>Từ ({currencyCode()})</label><input type="number" value={form.fee_from} onChange={set('fee_from')} placeholder="VD: 2000000" /></div>
          <div className="form-group"><label>Đến ({currencyCode()})</label><input type="number" value={form.fee_max} onChange={set('fee_max')} placeholder="VD: 3000000" /></div>
        </>}
        {form.fee_type === 'deal' && <div className="form-group"><label>Ghi chú thỏa thuận</label><input value={form.fee_note} onChange={set('fee_note')} placeholder="VD: tùy số video" /></div>}
      </div>

      <div className="form-grid" style={{ marginTop: 10 }}>
        <div className="form-group form-full"><label>STK Ngân hàng (không ghi CCCD)</label><input value={form.bank_info} onChange={set('bank_info')} placeholder="Số TK - Tên NH - Chủ TK" /></div>
        <div className="form-group form-full"><label>Ghi chú</label><textarea value={form.notes} onChange={set('notes')} placeholder="Thông tin thêm, lịch sử hợp tác..." /></div>
      </div>
    </Modal>
  );
}

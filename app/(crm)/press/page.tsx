'use client';

import { useState } from 'react';
import { useCrm } from '@/components/CrmProvider';
import PressFormModal from '@/components/press/PressFormModal';
import ProfileLink from '@/components/ProfileLink';
import { api, errorText } from '@/lib/api-client';
import { fmtMoney, safeUrl } from '@/lib/format';
import { OUTLET_FIELDS, RATE_FIELDS, type PressOutlet, type PressRate } from '@/lib/press';
import { useApi } from '@/lib/use-api';

export default function PressPage() {
  const { user, openModal, toast } = useCrm();
  const [version, setVersion] = useState(0);
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('');
  const [open, setOpen] = useState<Set<string>>(new Set());
  const { data, error } = useApi<PressOutlet[]>('/press', version);
  const admin = user?.role === 'admin';
  const reload = () => setVersion((v) => v + 1);

  const categories = [...new Set((data || []).flatMap((o) => o.rates.map((r) => String(r.category || ''))).filter(Boolean))].sort();
  const q = search.trim().toLowerCase();
  const has = (...v: unknown[]) => v.some((x) => String(x ?? '').toLowerCase().includes(q));
  // Khớp tên báo thì hiện cả bảng giá; không thì chỉ hiện các dòng giá khớp.
  const outlets = (data || []).flatMap((o) => {
    const whole = !q || has(o.name, o.link);
    const rates = o.rates.filter((r) => (!category || r.category === category) && (whole || has(r.position, r.category, r.placement, r.size)));
    return rates.length || (whole && !category) ? [{ ...o, shown: rates }] : [];
  });

  const outletForm = (o?: PressOutlet) => openModal(<PressFormModal key={o?.id ?? 'new'} title={o ? `✏️ ${o.name}` : '➕ Thêm tờ báo'} fields={OUTLET_FIELDS} method={o ? 'PATCH' : 'POST'} path={o ? `/press/${o.id}` : '/press'} value={o as unknown as Record<string, unknown>} onSaved={reload} />);
  const rateForm = (o: PressOutlet, r?: PressRate, copy?: boolean) => openModal(<PressFormModal key={`${o.id}-${r?.id ?? 'new'}-${copy}`} title={`${r && !copy ? '✏️ Sửa giá' : '➕ Thêm giá'} — ${o.name}`} fields={RATE_FIELDS} method={r && !copy ? 'PATCH' : 'POST'} path={r && !copy ? `/press/rates/${r.id}` : `/press/${o.id}/rates`} value={r} onSaved={() => { setOpen((s) => new Set(s).add(o.id)); reload(); }} />);

  async function remove(path: string, message: string) {
    if (!window.confirm(message)) return;
    try { await api(path, { method: 'DELETE' }); toast('Đã xóa', 'green'); reload(); } catch (e) { toast(errorText(e), 'red'); }
  }

  return (
    <>
      <div className="page-header">
        <h1>Báo chí</h1>
        <p>Các tờ báo đã hợp tác và bảng giá của từng báo</p>
      </div>
      <div className="filter-bar">
        <input type="text" placeholder="🔍 Tìm tên báo, vị trí..." style={{ width: 240 }} value={search} onChange={(e) => setSearch(e.target.value)} />
        <select value={category} onChange={(e) => setCategory(e.target.value)}>
          <option value="">Tất cả loại quảng cáo</option>
          {categories.map((c) => <option key={c} value={c}>{c}</option>)}
        </select>
        <button className="btn btn-primary btn-sm" style={{ marginLeft: 'auto' }} onClick={() => outletForm()}>+ Thêm tờ báo</button>
      </div>
      <div style={{ padding: '0 24px 24px' }}>
        {error && <p style={{ color: 'var(--red)' }}>{error}</p>}
        {!data && !error && <p>⏳ Đang tải...</p>}
        {data && !outlets.length && <p style={{ color: 'var(--fg3)' }}>{data.length ? 'Không có tờ báo nào khớp.' : 'Chưa có tờ báo nào. Bấm "+ Thêm tờ báo" để bắt đầu.'}</p>}
        {outlets.map((o) => {
          const shown = open.has(o.id) || !!q || !!category;
          return (
            <div key={o.id} style={{ background: 'var(--bg-alt)', border: '1px solid var(--border)', borderRadius: 12, padding: 16, marginBottom: 12 }}>
              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
                <div style={{ flex: 1, minWidth: 220 }}>
                  <strong style={{ fontSize: 15 }}>{o.name}</strong>
                  <div style={{ fontSize: 12, color: 'var(--fg2)', display: 'flex', gap: 10, flexWrap: 'wrap' }}>
                    {!!o.link && <ProfileLink url={String(o.link)} />}
                    {!!o.rate_card_url && <a href={safeUrl(String(o.rate_card_url))} target="_blank" rel="noreferrer" style={{ color: 'var(--org)' }}>Trang báo giá ↗</a>}
                    {[o.contact_name, o.phone, o.email].filter(Boolean).map((v) => <span key={String(v)}>{String(v)}</span>)}
                    {!!o.discount && <span>Chiết khấu: {String(o.discount)}</span>}
                  </div>
                  {!!o.notes && <div style={{ fontSize: 12, color: 'var(--fg3)' }}>{String(o.notes)}</div>}
                </div>
                <button className="btn btn-ghost btn-sm" aria-expanded={shown} onClick={() => setOpen((s) => { const n = new Set(s); if (!n.delete(o.id)) n.add(o.id); return n; })}>{shown ? '▾' : '▸'} {o.rates.length} giá</button>
                <button className="btn btn-ghost btn-sm" onClick={() => rateForm(o)}>+ Giá</button>
                <button className="btn btn-ghost btn-sm" title="Sửa tờ báo" onClick={() => outletForm(o)}>✏️</button>
                {admin && <button className="btn btn-danger btn-sm" title="Xóa tờ báo" onClick={() => remove(`/press/${o.id}`, `XÓA VĨNH VIỄN "${o.name}" và ${o.rates.length} dòng giá? Không thể hoàn tác.`)}>🗑️</button>}
              </div>
              {shown && o.shown.length > 0 && (
                <div className="table-wrap" style={{ overflowX: 'auto', marginTop: 10 }}>
                  <table>
                    <thead><tr><th>Loại</th><th>Vị trí / gói</th><th>Kích thước</th><th>Chuyên mục</th><th>Đơn vị</th><th>Giá niêm yết</th><th>Cast TT</th><th>Cast HĐ</th><th>Hiệu quả</th><th>Ghi chú</th><th></th></tr></thead>
                    <tbody>
                      {o.shown.map((r) => (
                        <tr key={r.id}>
                          <td>{r.category}</td>
                          <td style={{ fontWeight: 600 }}>{r.position}{r.demo_url && <> <a href={safeUrl(String(r.demo_url))} target="_blank" rel="noreferrer" style={{ color: 'var(--org)', fontWeight: 400 }}>demo ↗</a></>}</td>
                          <td>{r.size}</td>
                          <td>{r.placement}</td>
                          <td>{r.unit}</td>
                          {(['list_price', 'cast_tt', 'cast_hd'] as const).map((k) => <td key={k} className="mono" style={{ whiteSpace: 'nowrap' }}>{fmtMoney(r[k] as number | null) || '—'}</td>)}
                          <td>{r.reach}</td>
                          <td style={{ maxWidth: 220 }}>{r.notes}</td>
                          <td style={{ whiteSpace: 'nowrap' }}>
                            <button className="btn btn-ghost btn-xs" title="Sửa" onClick={() => rateForm(o, r)}>✏️</button>
                            <button className="btn btn-ghost btn-xs" title="Chép thành dòng mới" onClick={() => rateForm(o, r, true)}>⧉</button>
                            {admin && <button className="btn btn-ghost btn-xs" title="Xóa" onClick={() => remove(`/press/rates/${r.id}`, `Xóa dòng giá "${r.position}"?`)}>✕</button>}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </>
  );
}

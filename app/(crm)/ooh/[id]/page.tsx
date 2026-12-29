'use client';

import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { useState } from 'react';
import { useCrm } from '@/components/CrmProvider';
import Designer from '@/components/ooh/Designer';
import { uploadImage } from '@/components/ooh/upload';
import PressFormModal from '@/components/press/PressFormModal';
import { api, errorText, send } from '@/lib/api-client';
import { fmtMoney, safeUrl } from '@/lib/format';
import { OOH_FIELDS, type OohAd, type OohImage } from '@/lib/ooh';
import { useApi } from '@/lib/use-api';

const panel = { background: 'var(--bg-alt)', border: '1px solid var(--border)', borderRadius: 12, padding: 18 };

export default function OohDetailPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const { user, openModal, toast } = useCrm();
  const [version, setVersion] = useState(0);
  const [drive, setDrive] = useState('');
  const [busy, setBusy] = useState('');
  const [design, setDesign] = useState<{ key: string; from?: OohImage } | null>(null);
  const { data: ad, error } = useApi<OohAd>(`/ooh/${id}`, version);
  const reload = () => setVersion((v) => v + 1);
  const admin = user?.role === 'admin';
  if (!ad) return <div className="page-header"><p>{error || '⏳ Đang tải...'}</p></div>;

  async function upload(files: File[]) {
    let done = 0;
    for (const [i, file] of files.entries()) {
      setBusy(`Đang tải ảnh ${i + 1}/${files.length}`);
      try { await uploadImage(id, file, file.name); done++; } catch (e) { toast(`${file.name}: ${errorText(e)}`, 'red'); }
    }
    setBusy('');
    if (done) { toast(`✅ Đã tải lên ${done} ảnh`, 'green'); reload(); }
  }

  async function fromDrive() {
    if (!drive.trim()) return toast('⚠️ Dán link ảnh trên Drive', 'red');
    setBusy('Đang lấy ảnh từ Drive...');
    try { await send('POST', `/ooh/${id}/drive`, { url: drive.trim() }); setDrive(''); toast('✅ Đã lấy ảnh', 'green'); reload(); } catch (e) { toast(errorText(e), 'red'); }
    setBusy('');
  }

  async function removeImage(image: OohImage) {
    if (!window.confirm(`XÓA VĨNH VIỄN ảnh "${image.name}"? Không thể hoàn tác.`)) return;
    try { await api(`/ooh/images/${image.id}`, { method: 'DELETE' }); reload(); } catch (e) { toast(errorText(e), 'red'); }
  }

  async function removeAd() {
    if (!window.confirm(`XÓA VĨNH VIỄN "${ad!.name}" cùng ${ad!.images.length} ảnh? Không thể hoàn tác.`)) return;
    try { await api(`/ooh/${id}`, { method: 'DELETE' }); toast('Đã xóa', 'green'); router.push('/ooh'); } catch (e) { toast(errorText(e), 'red'); }
  }

  const show = (type: string, value: unknown) => (type === 'money' ? fmtMoney(value as number) : type === 'url' && value ? <a href={safeUrl(String(value))} target="_blank" rel="noreferrer" style={{ color: 'var(--org)' }}>Mở link ↗</a> : String(value ?? ''));

  return (
    <>
      <div className="page-header" style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
        <h1 style={{ flex: 1, minWidth: 200 }}>{ad.name}</h1>
        <Link className="btn btn-ghost btn-sm" href="/ooh" style={{ textDecoration: 'none' }}>← Danh sách OOH</Link>
        <button className="btn btn-primary btn-sm" onClick={() => openModal(<PressFormModal key={`ooh-${id}`} title={`✏️ ${ad.name}`} fields={OOH_FIELDS} method="PATCH" path={`/ooh/${id}`} value={ad} onSaved={reload} />)}>✏️ Sửa</button>
        {admin && <button className="btn btn-danger btn-sm" onClick={removeAd}>🗑️ Xóa</button>}
      </div>
      <div style={{ padding: '0 24px 24px', display: 'flex', flexDirection: 'column', gap: 16 }}>
        <div style={panel}>
          {OOH_FIELDS.filter((f) => f.key !== 'name' && ad[f.key] != null && ad[f.key] !== '').map((f) => (
            <div key={f.key} className="info-row"><span>{f.label}</span><strong style={{ overflowWrap: 'anywhere', textAlign: 'right' }}>{show(f.type, ad[f.key])}</strong></div>
          ))}
        </div>

        <div style={panel}>
          <div style={{ fontWeight: 700, marginBottom: 10 }}>🖼️ Ảnh và mẫu thiết kế ({ad.images.length})</div>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center', marginBottom: 12 }}>
            <label className="btn btn-ghost btn-sm" style={{ cursor: 'pointer' }}>
              ⬆️ Tải ảnh từ máy
              <input type="file" multiple accept="image/png,image/jpeg,image/webp,image/gif" style={{ display: 'none' }} disabled={!!busy} onChange={(e) => { upload([...(e.target.files || [])]); e.target.value = ''; }} />
            </label>
            <input value={drive} onChange={(e) => setDrive(e.target.value)} placeholder="Dán link file ảnh trên Drive" style={{ flex: 1, minWidth: 200 }} />
            <button className="btn btn-ghost btn-sm" disabled={!!busy} onClick={fromDrive}>Lấy từ Drive</button>
            <button className="btn btn-primary btn-sm" onClick={() => setDesign({ key: `new-${version}` })}>🎨 Thiết kế mới</button>
          </div>
          {busy && <p style={{ fontSize: 13 }}>⏳ {busy}</p>}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill,minmax(180px,1fr))', gap: 10 }}>
            {ad.images.map((image) => (
              <div key={image.id} style={{ border: '1px solid var(--border)', borderRadius: 8, padding: 6 }}>
                <a href={`/api/ooh/images/${image.id}`} target="_blank" rel="noreferrer">
                  <img src={`/api/ooh/images/${image.id}`} alt={image.name} style={{ width: '100%', height: 130, objectFit: 'contain', display: 'block' }} />
                </a>
                <div style={{ fontSize: 11, overflowWrap: 'anywhere', margin: '4px 0' }}>{image.design ? '🎨 ' : ''}{image.name}</div>
                <div style={{ display: 'flex', gap: 4 }}>
                  <a className="btn btn-ghost btn-xs" href={`/api/ooh/images/${image.id}?download=1`} style={{ textDecoration: 'none' }}>⬇️ Tải</a>
                  {image.design && <button className="btn btn-ghost btn-xs" onClick={() => setDesign({ key: image.id, from: image })}>✏️ Sửa mẫu</button>}
                  {admin && <button className="btn btn-danger btn-xs" style={{ marginLeft: 'auto' }} onClick={() => removeImage(image)}>🗑️</button>}
                </div>
              </div>
            ))}
          </div>
        </div>

        {design && <Designer key={design.key} adId={id} images={ad.images} from={design.from} onClose={() => setDesign(null)} onSaved={() => { setDesign(null); reload(); }} />}
      </div>
    </>
  );
}

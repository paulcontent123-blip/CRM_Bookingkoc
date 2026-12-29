'use client';

import { useEffect, useState } from 'react';
import { useCrm } from '@/components/CrmProvider';
import { api, errorText, send } from '@/lib/api-client';
import { useApi } from '@/lib/use-api';
import { DOC_MIME } from '@/lib/server/validation';
import type { Koc } from '@/lib/types';

interface Doc { id: string; kind: 'contract' | 'bbnt' | 'template'; name: string; file_name: string | null; size: number | null; notes: string | null; koc_id: string | null; campaign_id: string | null; created_at: string; koc: { name: string } | null; campaign: { name: string } | null }

const KIND_LABEL = { contract: '📝 Hợp đồng', bbnt: '✅ BBNT', template: '📄 Template' } as const;
const size = (n: number | null) => (!n ? '' : n > 1048576 ? `${(n / 1048576).toFixed(1)} MB` : `${Math.max(1, Math.round(n / 1024))} KB`);
const mimeOf = (f: File) => f.type || DOC_MIME[f.name.split('.').pop()?.toLowerCase() || '']?.[0] || '';

/** Danh sách + tải lên tài liệu. template=true: kho file mẫu. kocId/campaignId: chỉ tài liệu của đối tượng đó. */
export default function DocumentsPanel({ template, kocId, campaignId }: { template?: boolean; kocId?: string; campaignId?: string }) {
  const { user, toast } = useCrm();
  const [version, setVersion] = useState(0);
  const [kind, setKind] = useState('');
  const [search, setSearch] = useState('');
  const [open, setOpen] = useState(false);
  const qs = new URLSearchParams({ ...(template ? { kind: 'template' } : kind ? { kind } : {}), ...(kocId ? { koc_id: kocId } : {}), ...(campaignId ? { campaign_id: campaignId } : {}), ...(search ? { search } : {}) });
  const { data: docs, error } = useApi<Doc[]>(`/documents?${qs}`, version);
  const canUpload = !template || user?.role === 'admin';
  const reload = () => setVersion((v) => v + 1);

  async function download(d: Doc) {
    try { window.open((await api<{ url: string }>(`/documents/${d.id}/download`)).url, '_blank', 'noopener'); } catch (e) { toast(errorText(e), 'red'); }
  }
  async function remove(d: Doc) {
    if (!window.confirm(`XÓA VĨNH VIỄN "${d.name}"?\nFile sẽ bị xóa khỏi hệ thống, không thể hoàn tác.`)) return;
    try { await send('DELETE', `/documents/${d.id}`); toast('🗑️ Đã xóa tài liệu', 'green'); reload(); } catch (e) { toast(errorText(e), 'red'); }
  }

  return (
    <div>
      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 12 }}>
        {!template && !kocId && !campaignId && (
          <select value={kind} onChange={(e) => setKind(e.target.value)} style={{ width: 150 }}>
            <option value="">Tất cả loại</option><option value="contract">Hợp đồng</option><option value="bbnt">BBNT</option>
          </select>
        )}
        <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="🔍 Tìm theo tên tài liệu..." style={{ flex: 1, minWidth: 160 }} />
        {canUpload && <button className="btn btn-primary btn-sm" onClick={() => setOpen((o) => !o)}>{open ? 'Đóng' : template ? '⬆️ Tải template lên' : '⬆️ Tải tài liệu lên'}</button>}
      </div>
      {open && <UploadForm template={template} kocId={kocId} campaignId={campaignId} onDone={() => { setOpen(false); reload(); }} />}
      {error && <p style={{ color: 'var(--red)', fontSize: 13 }}>{error}</p>}
      {docs && !docs.length && <p style={{ color: 'var(--fg3)', fontSize: 13, padding: '16px 0' }}>Chưa có tài liệu nào.</p>}
      {(docs || []).map((d) => (
        <div key={d.id} className="info-row" style={{ gap: 8, flexWrap: 'wrap' }}>
          <span style={{ flex: 1, minWidth: 180 }}>
            <strong>{d.name}</strong><br />
            <small style={{ color: 'var(--fg3)' }}>
              {KIND_LABEL[d.kind]}{d.koc && !kocId ? ` · ${d.koc.name}` : ''}{d.campaign && !campaignId ? ` · ${d.campaign.name}` : ''} · {size(d.size)} · {new Date(d.created_at).toLocaleDateString('vi-VN')}
            </small>
            {d.notes && <small style={{ display: 'block', color: 'var(--fg2)' }}>{d.notes}</small>}
          </span>
          {(d.kind !== 'contract' || user?.role === 'admin') && <button className="btn btn-ghost btn-sm" onClick={() => download(d)}>⬇️ Tải về</button>}
          {user?.role === 'admin' && <button className="btn btn-danger btn-sm" onClick={() => remove(d)}>🗑️</button>}
        </div>
      ))}
    </div>
  );
}

function UploadForm({ template, kocId, campaignId, onDone }: { template?: boolean; kocId?: string; campaignId?: string; onDone: () => void }) {
  const { campaigns, toast } = useCrm();
  const [kind, setKind] = useState(template ? 'template' : 'contract');
  const [name, setName] = useState('');
  const [notes, setNotes] = useState('');
  const [files, setFiles] = useState<File[]>([]);
  const [progress, setProgress] = useState('');
  const [camp, setCamp] = useState(campaignId || '');
  const [koc, setKoc] = useState<{ id: string; name: string } | null>(null);
  const [kocSearch, setKocSearch] = useState('');
  const [found, setFound] = useState<Koc[]>([]);
  const [busy, setBusy] = useState(false);
  const showPickers = !template;

  useEffect(() => {
    if (kocSearch.trim().length < 2) { setFound([]); return; }
    const t = setTimeout(() => api<{ rows: Koc[] }>(`/koc?search=${encodeURIComponent(kocSearch.trim())}`).then((r) => setFound(r.rows.slice(0, 6))).catch(() => setFound([])), 300);
    return () => clearTimeout(t);
  }, [kocSearch]);

  async function submit() {
    if (!files.length) return toast('⚠️ Chọn file cần tải lên', 'red');
    if (files.length === 1 && !name.trim()) return toast('⚠️ Nhập tên tài liệu', 'red');
    if (!template && !kocId && !koc) return toast('⚠️ Chọn KOC cho tài liệu', 'red');
    setBusy(true);
    const failed: File[] = [];
    let lastError = '';
    for (const [i, file] of files.entries()) {
      setProgress(`${i + 1}/${files.length}`);
      try {
        const mime = mimeOf(file);
        const sign = await send<{ path: string; signedUrl: string }>('POST', '/documents/sign', { kind, file_name: file.name, mime, size: file.size });
        const fd = new FormData();
        fd.append('cacheControl', '3600');
        fd.append('', new File([file], file.name, { type: mime })); // HEIC thường không có sẵn kiểu file
        const up = await fetch(sign.signedUrl, { method: 'PUT', body: fd });
        if (!up.ok) throw new Error('Tải file lên thất bại, thử lại.');
        // Nhiều file: mỗi tài liệu lấy tên file, thêm tiền tố nếu có nhập.
        const own = file.name.replace(/\.[^.]+$/, '');
        const title = files.length === 1 ? name.trim() : [name.trim(), own].filter(Boolean).join(' - ');
        await send('POST', '/documents', { kind, name: title.slice(0, 200), storage_path: sign.path, file_name: file.name, mime, size: file.size, koc_id: kocId || koc?.id || null, campaign_id: camp || null, notes: notes.trim() || null });
      } catch (e) {
        failed.push(file);
        lastError = `${file.name}: ${errorText(e)}`;
      }
    }
    if (!failed.length) {
      toast(`✅ Đã tải lên ${files.length} tài liệu`, 'green');
      return onDone();
    }
    // Giữ lại file lỗi để bấm Lưu lần nữa.
    setFiles(failed);
    setProgress('');
    setBusy(false);
    toast(`Lỗi ${failed.length} file. ${lastError}`, 'red');
  }

  return (
    <div style={{ background: 'var(--bg)', border: '1px solid var(--border)', borderRadius: 10, padding: 14, marginBottom: 14 }}>
      <div className="form-grid">
        {!template && (
          <div className="form-group"><label>Loại</label>
            <select value={kind} onChange={(e) => setKind(e.target.value)}><option value="contract">📝 Hợp đồng</option><option value="bbnt">✅ BBNT</option></select>
          </div>
        )}
        <div className="form-group"><label>{files.length > 1 ? 'Tiền tố tên (không bắt buộc)' : 'Tên tài liệu *'}</label><input value={name} onChange={(e) => setName(e.target.value)} placeholder={template ? 'VD: Hợp đồng KOC Standard' : 'VD: HĐ Linh Hồng Nguyên - AEON 20.10'} /></div>
        {showPickers && !kocId && (
          <div className="form-group form-full"><label>KOC *</label>
            {koc ? (
              <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}><strong>{koc.name}</strong><button className="btn btn-ghost btn-sm" onClick={() => { setKoc(null); setKocSearch(''); }}>Đổi</button></div>
            ) : (
              <>
                <input value={kocSearch} onChange={(e) => setKocSearch(e.target.value)} placeholder="Gõ tên KOC để tìm (ít nhất 2 ký tự)" />
                {found.map((k) => <div key={k.id} className="info-row" style={{ cursor: 'pointer' }} onClick={() => setKoc({ id: k.id, name: k.name })}><span>{k.name}</span></div>)}
              </>
            )}
          </div>
        )}
        {showPickers && !campaignId && (
          <div className="form-group form-full"><label>Campaign (không bắt buộc)</label>
            <select value={camp} onChange={(e) => setCamp(e.target.value)}><option value="">— Không gắn campaign</option>{campaigns.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select>
          </div>
        )}
        <div className="form-group form-full"><label>Ghi chú</label><input value={notes} onChange={(e) => setNotes(e.target.value)} /></div>
        <div className="form-group form-full"><label>File * (chọn được nhiều file: PDF, Word, Excel, PNG, JPG, HEIC — mỗi file tối đa 20 MB){files.length > 1 ? ` · đã chọn ${files.length}` : ''}</label>
          <input type="file" multiple accept=".pdf,.doc,.docx,.xls,.xlsx,.png,.jpg,.jpeg,.heic,.heif" onChange={(e) => { const list = [...(e.target.files || [])]; setFiles(list); if (list.length === 1 && !name) setName(list[0].name.replace(/\.[^.]+$/, '')); else if (list.length > 1) setName(''); }} />
        </div>
      </div>
      <button className="btn btn-primary btn-sm" style={{ marginTop: 10 }} disabled={busy} onClick={submit}>{busy ? `⏳ Đang tải lên ${progress}` : '💾 Lưu tài liệu'}</button>
    </div>
  );
}

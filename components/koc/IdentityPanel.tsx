'use client';

import { useState } from 'react';
import { useCrm } from '@/components/CrmProvider';
import { api, errorText, send } from '@/lib/api-client';
import { IDENTITY_FIELDS, IDENTITY_LABELS, type KocIdentity } from '@/lib/identity';
import { useApi } from '@/lib/use-api';

function Panel({ id }: { id: string }) {
  const { kocVersion, toast } = useCrm();
  const { data, error } = useApi<KocIdentity | null>(`/koc/${id}/identity`, kocVersion);
  if (error) return <div style={{ fontSize: 12, color: 'var(--red)', marginBottom: 10 }}>{error}</div>;
  const rows = IDENTITY_FIELDS.filter((f) => data?.[f]);
  const [version, setVersion] = useState(0);
  const files = useApi<{ id: string; file_name: string }[]>(`/identity-files?koc_id=${id}`, kocVersion + version).data || [];
  const extra = Object.entries(data?.extra || {});
  if (!rows.length && !files.length && !extra.length) return null;

  async function open(fileId: string) {
    try { window.open((await api<{ url: string }>(`/identity-files/${fileId}`)).url, '_blank', 'noopener'); } catch (e) { toast(errorText(e), 'red'); }
  }
  async function remove(fileId: string, name: string) {
    if (!window.confirm(`XÓA VĨNH VIỄN ảnh "${name}"? Không thể hoàn tác.`)) return;
    try { await send('DELETE', `/identity-files/${fileId}`); setVersion((v) => v + 1); } catch (e) { toast(errorText(e), 'red'); }
  }
  return (
    <div style={{ background: 'var(--bg)', borderRadius: 8, padding: '6px 12px', marginBottom: 12 }}>
      <div style={{ fontSize: 11, fontWeight: 700, textTransform: 'uppercase', color: 'var(--fg3)', padding: '4px 0 6px' }}>🪪 Hồ sơ hợp đồng (chỉ admin)</div>
      {rows.map((f) => {
        const value = data![f]!;
        return (
          <div key={f} className="info-row">
            <span>{IDENTITY_LABELS[f]}</span>
            <strong style={{ overflowWrap: 'anywhere', textAlign: 'right' }}>
              {value.startsWith('https://') ? <a href={value} target="_blank" rel="noreferrer">Mở trên Drive</a> : value}
            </strong>
          </div>
        );
      })}
      {extra.length > 0 && <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--fg3)', padding: '8px 0 4px' }}>Cột thêm từ sheet</div>}
      {extra.map(([label, value]) => (
        <div key={label} className="info-row">
          <span>{label}</span>
          <strong style={{ overflowWrap: 'anywhere', textAlign: 'right' }}>
            {value.startsWith('https://') ? <a href={value} target="_blank" rel="noreferrer">Mở link</a> : value}
          </strong>
        </div>
      ))}
      {files.map((x) => (
        <div key={x.id} className="info-row" style={{ gap: 8 }}>
          <span style={{ flex: 1, overflowWrap: 'anywhere' }}>{x.file_name}</span>
          <button className="btn btn-ghost btn-xs" onClick={() => open(x.id)}>Xem</button>
          <button className="btn btn-danger btn-xs" onClick={() => remove(x.id, x.file_name)}>🗑️</button>
        </div>
      ))}
    </div>
  );
}

/** Tài khoản không phải admin thì không gọi API. */
export default function IdentityPanel({ id }: { id: string }) {
  const { user } = useCrm();
  return user?.role === 'admin' ? <Panel id={id} /> : null;
}

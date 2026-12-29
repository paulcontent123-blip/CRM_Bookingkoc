'use client';

import { useCrm } from '@/components/CrmProvider';
import { IDENTITY_FIELDS, IDENTITY_LABELS, type KocIdentity } from '@/lib/identity';
import { useApi } from '@/lib/use-api';

function Panel({ id }: { id: string }) {
  const { kocVersion } = useCrm();
  const { data, error } = useApi<KocIdentity | null>(`/koc/${id}/identity`, kocVersion);
  if (error) return <div style={{ fontSize: 12, color: 'var(--red)', marginBottom: 10 }}>{error}</div>;
  const rows = IDENTITY_FIELDS.filter((f) => data?.[f]);
  if (!rows.length) return null;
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
    </div>
  );
}

/** Tài khoản không phải admin thì không gọi API. */
export default function IdentityPanel({ id }: { id: string }) {
  const { user } = useCrm();
  return user?.role === 'admin' ? <Panel id={id} /> : null;
}

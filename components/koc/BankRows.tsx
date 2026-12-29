'use client';

import { useCrm } from '@/components/CrmProvider';
import { bankOf } from '@/lib/bank';
import type { Koc } from '@/lib/types';

/** Ngân hàng, số TK, chủ TK tách riêng; tách không đủ thì hiện thêm nội dung gốc. */
export default function BankRows({ koc }: { koc: Koc }) {
  const { toast } = useCrm();
  const original = koc.bank_info || koc.bank_account;
  if (!original) return null;
  const b = bankOf(koc);
  const rows: [string, string][] = [['🏦 Ngân hàng', [b.bank, b.branch && `CN ${b.branch}`].filter(Boolean).join(' – ')], ['Số tài khoản', b.account], ['Chủ tài khoản', b.holder]];
  const complete = b.bank && b.account && b.holder;

  async function copy() {
    try { await navigator.clipboard.writeText(b.account); toast('Đã chép số tài khoản', 'green'); } catch { toast('Không chép được, hãy bôi đen để chép', 'red'); }
  }

  return (
    <>
      {rows.filter(([, v]) => v).map(([label, v]) => (
        <div key={label} className="info-row">
          <span>{label}</span>
          <strong style={{ overflowWrap: 'anywhere', textAlign: 'right' }}>
            {v}
            {v === b.account && <button className="btn btn-ghost btn-xs" style={{ marginLeft: 6 }} title="Chép số tài khoản" onClick={copy}>📋</button>}
          </strong>
        </div>
      ))}
      {!complete && (
        <div className="info-row">
          <span>TK (nội dung gốc)</span>
          <strong style={{ whiteSpace: 'pre-line', overflowWrap: 'anywhere', textAlign: 'right', fontSize: 12 }}>{original}</strong>
        </div>
      )}
    </>
  );
}

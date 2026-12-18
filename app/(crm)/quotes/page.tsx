'use client';

import { currencyCode } from '@/lib/market';
import Link from 'next/link';
import { useState } from 'react';
import { useCrm } from '@/components/CrmProvider';
import OwnerSelect from '@/components/OwnerSelect';
import Pagination from '@/components/Pagination';
import ProfileLink from '@/components/ProfileLink';
import { errorText, send } from '@/lib/api-client';
import { KOC_PER_PAGE } from '@/lib/constants';
import { fmtFollowers, fmtNum } from '@/lib/format';
import type { Koc } from '@/lib/types';
import { useApi } from '@/lib/use-api';

type Row = Koc & { quote_status: string | null; quote_note: string | null; owner_id: string | null };

export default function QuotesPage() {
  const { toast, kocVersion, kocChanged } = useCrm();
  const [status, setStatus] = useState('');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const list = useApi<{ rows: Row[]; total: number }>(`/quotes?${new URLSearchParams({ status, search, page: String(page) })}`, kocVersion);

  async function save(id: string, patch: Record<string, unknown>, msg: string) {
    try {
      await send('PATCH', '/quotes', { id, ...patch });
      toast(msg, 'green');
      kocChanged();
    } catch (e) {
      toast(errorText(e), 'red');
    }
  }

  return (
    <>
      <div className="page-header"><h1>Chờ báo giá</h1><p>{fmtNum(list.data?.total)} KOC chưa có giá · nhập giá xong KOC sẽ rời danh sách</p></div>
      <div className="filter-bar">
        <input type="text" placeholder="🔍 Tìm tên, link, SĐT..." style={{ width: 220 }} value={search} onChange={(e) => { setSearch(e.target.value); setPage(1); }} />
        <select value={status} onChange={(e) => { setStatus(e.target.value); setPage(1); }}>
          <option value="">Tất cả</option>
          <option value="todo">Chưa liên hệ</option>
          <option value="contacted">Đã liên hệ, chờ giá</option>
          <option value="declined">Từ chối / không phản hồi</option>
        </select>
      </div>
      <div className="table-wrap" style={{ padding: '0 24px' }}>
        {list.error && <p style={{ color: 'var(--red)' }}>{list.error}</p>}
        <table>
          <thead><tr><th>Tên KOC</th><th>Followers</th><th>Liên hệ</th><th>Trạng thái</th><th>Ghi chú</th><th>Phụ trách</th><th>Cast báo giá ({currencyCode()})</th></tr></thead>
          <tbody>
            {list.data?.rows.map((k) => (
              <tr key={k.id}>
                <td>
                  <Link href={`/koc/${k.id}`} style={{ fontWeight: 600, color: 'inherit' }}>{k.name}</Link>
                  <div style={{ fontSize: 11, color: 'var(--fg3)' }}><ProfileLink url={k.platform_link} /></div>
                </td>
                <td className="mono">{fmtFollowers(k.followers) || '—'}</td>
                <td style={{ fontSize: 12 }}>{k.phone || k.email || '—'}</td>
                <td>
                  <select style={{ minWidth: 190 }} value={k.quote_status || ''} onChange={(e) => save(k.id, { quote_status: e.target.value || null }, '✅ Đã cập nhật ' + k.name)}>
                    <option value="">Chưa liên hệ</option>
                    <option value="contacted">Đã liên hệ, chờ giá</option>
                    <option value="declined">Từ chối / không phản hồi</option>
                  </select>
                </td>
                <td><input defaultValue={k.quote_note || ''} placeholder="Ghi chú..." style={{ minWidth: 140 }} onBlur={(e) => e.target.value !== (k.quote_note || '') && save(k.id, { quote_note: e.target.value || null }, '✅ Đã lưu ghi chú')} /></td>
                <td><OwnerSelect value={k.owner_id || ''} onChange={(v) => save(k.id, { owner_id: v || null }, '✅ Đã giao ' + k.name)} /></td>
                <td>
                  <form style={{ display: 'flex', gap: 6 }} onSubmit={(e) => {
                    e.preventDefault();
                    const v = parseInt(new FormData(e.currentTarget).get('price') as string);
                    if (v > 0) save(k.id, { cast_tt: v }, `✅ Đã lưu giá của ${k.name}`);
                  }}>
                    <input name="price" type="number" min={1} placeholder="VD: 2000000" style={{ width: 120 }} />
                    <button className="btn btn-ghost btn-sm">Lưu</button>
                  </form>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <Pagination current={page} total={Math.ceil((list.data?.total || 0) / KOC_PER_PAGE)} onChange={setPage} />
    </>
  );
}

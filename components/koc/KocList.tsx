'use client';

import { currentMarket } from '@/lib/market';
import { useEffect, useState } from 'react';
import { useCrm } from '@/components/CrmProvider';
import KocFormModal from '@/components/koc/KocFormModal';
import KocBulkBar from '@/components/koc/KocBulkBar';
import KocCountReconcileModal from '@/components/koc/KocCountReconcileModal';
import KocDuplicatesModal from '@/components/koc/KocDuplicatesModal';
import KocGrid from '@/components/koc/KocGrid';
import KocTable from '@/components/koc/KocTable';
import Pagination from '@/components/Pagination';
import { CATEGORIES, KOC_PER_PAGE } from '@/lib/constants';
import { feeFilters } from '@/lib/fee';
import { fmtNum } from '@/lib/format';
import { errorText, send } from '@/lib/api-client';
import type { Koc, KocFilters } from '@/lib/types';
import { useApi } from '@/lib/use-api';

const TITLES = { person: 'Database KOC', page: 'Fanpage', group: 'Group Facebook' };

/** Mỗi menu chỉ hiện đúng một dạng kênh; bộ lọc riêng của KOC (platform, loại, nhãn) ẩn ở Fanpage và Group. */
export default function KocList({ kind = 'person' }: { kind?: 'person' | 'page' | 'group' }) {
  const isKoc = kind === 'person';
  const { filters, setFilters, openModal, toast, kocVersion, kocChanged, user } = useCrm();
  const [search, setSearch] = useState(filters.search);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const onSelect = (ids: string[], on: boolean) => setSelected((prev) => {
    const next = new Set(prev);
    ids.forEach((id) => (on ? next.add(id) : next.delete(id)));
    return next;
  });
  useEffect(() => {
    // Chờ người dùng gõ xong rồi mới gọi máy chủ.
    const t = setTimeout(() => setSearch(filters.search), 300);
    return () => clearTimeout(t);
  }, [filters.search]);

  useEffect(() => { setFilters({ page: 1 }); setSelected(new Set()); }, [kind, setFilters]);

  const query = new URLSearchParams({ search, platform: isKoc ? filters.platform : '', status: filters.status, type: isKoc ? filters.type : '', category: isKoc ? filters.category : '', fee: filters.fee, kind, worked: filters.worked, missing: filters.missing, page: String(filters.page) });
  const list = useApi<{ rows: Koc[]; total: number; page: number }>(`/koc?${query}`, kocVersion);
  const dups = useApi<{ count: number }>(user?.role === 'admin' ? '/koc/duplicates' : '', kocVersion);

  const total = list.data?.total || 0;
  const current = list.data?.page || 1;
  const pages = Math.ceil(total / KOC_PER_PAGE);
  const start = (current - 1) * KOC_PER_PAGE;
  const rows = list.data?.rows || [];
  const set = (patch: Partial<KocFilters>) => setFilters({ ...patch, page: 1 });

  return (
    <>
      <div className="page-header">
        <h1>{TITLES[kind]}</h1>
        <p>{isKoc ? 'KOC / KOL · Fanpage và Group nằm ở menu riêng' : 'Tự nhận theo link, sửa được ở ô "Dạng kênh" của từng hồ sơ'}</p>
      </div>
      <div className="filter-bar">
        <input type="text" placeholder="🔍 Tìm tên, link..." style={{ width: 220 }} value={filters.search} onChange={(e) => set({ search: e.target.value })} />
        {isKoc && <select value={filters.platform} onChange={(e) => set({ platform: e.target.value })}>
          <option value="">Tất cả platform</option>
          <option value="tiktok">🎵 TikTok</option>
          <option value="threads">🧵 Threads</option>
          <option value="instagram">📸 Instagram</option>
          <option value="youtube">▶ YouTube</option>
          <option value="facebook">👥 Facebook</option>
        </select>}
        <select value={filters.status} onChange={(e) => set({ status: e.target.value })}>
          <option value="">Tất cả trạng thái</option>
          <option value="active">✅ Active</option>
          <option value="pending">⏳ Pending</option>
          <option value="data_only">📋 Data only</option>
          <option value="blacklisted">🚫 Blacklist</option>
        </select>
        {isKoc && <select value={filters.type} onChange={(e) => set({ type: e.target.value })}>
          <option value="">Tất cả loại</option>
          <option value="influencer">⭐ Influencer</option>
          <option value="seeding">🌿 Seeding</option>
          <option value="freecast">💜 Freecast Affiliate</option>
          <option value="foreign">✈️ Foreign KOC</option>
          <option value="livestream">📡 Livestream KOC</option>
          <option value="model">👑 Hoa hậu / Model</option>
          <option value="Model Shooting">📸 Model Shooting</option>
        </select>}
        {isKoc && <select value={filters.category} onChange={(e) => set({ category: e.target.value })}>
          <option value="">Tất cả nhãn</option>
          {[...CATEGORIES.slice(0, -1), 'Game/Streamer', 'Khác'].map((c) => <option key={c} value={c}>{c}</option>)}
        </select>}
        <select value={filters.fee} onChange={(e) => set({ fee: e.target.value })}>
          <option value="">Tất cả mức phí</option>
          {feeFilters().map((x) => <option key={x.value} value={x.value}>{x.label}</option>)}
        </select>
        <select value={filters.missing} onChange={(e) => set({ missing: e.target.value })}>
          <option value="">Đủ hay thiếu đều hiện</option>
          <option value="followers">Thiếu followers</option>
          <option value="price">Thiếu giá cast</option>
          <option value="phone">Thiếu SĐT</option>
          <option value="email">Thiếu email</option>
          <option value="bank_info">Thiếu tài khoản ngân hàng</option>
        </select>
        <label style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 13, cursor: 'pointer' }} title="Có ít nhất 1 campaign">
          <input type="checkbox" style={{ width: 'auto' }} checked={!!filters.worked} onChange={(e) => set({ worked: e.target.checked ? '1' : '' })} /> Đã hợp tác
        </label>
        <div style={{ marginLeft: 'auto', display: 'flex', gap: 6 }}>
          <button className={`btn btn-sm ${filters.view === 'table' ? 'btn-primary' : 'btn-ghost'}`} onClick={() => setFilters({ view: 'table' })}>☰ Bảng</button>
          <button className={`btn btn-sm ${filters.view === 'grid' ? 'btn-primary' : 'btn-ghost'}`} onClick={() => setFilters({ view: 'grid' })}>⊞ Lưới</button>
          {!!dups.data?.count && <button className="btn btn-sm" style={{ background: 'var(--amber-bg)', color: 'var(--amber)', border: '1px solid var(--amber)' }} title="KOC dùng chung link kênh" onClick={() => openModal(<KocDuplicatesModal key="dups" />)}>⚠️ KOC trùng ({dups.data.count})</button>}
          {user?.role === 'admin' && <a className="btn btn-ghost btn-sm" href={`/api/koc/export?${query}&market=${currentMarket()}`} title="Tải danh sách đang lọc (mở bằng Excel)" style={{ textDecoration: 'none' }}>⬇️ Xuất Excel</a>}
          {user?.role === 'admin' && <button className="btn btn-ghost btn-sm" title="Tính lại số campaign của KOC (có xem trước)" onClick={() => openModal(<KocCountReconcileModal key="recon" />)}>🔄 Đối soát</button>}
          <button className="btn btn-primary btn-sm" onClick={() => openModal(<KocFormModal key="new" />)}>+ Thêm KOC</button>
        </div>
      </div>
      {selected.size > 0 && <KocBulkBar ids={[...selected]} onClear={() => setSelected(new Set())} />}
      <div style={{ padding: '0 24px', marginBottom: 8, fontSize: 12, color: 'var(--fg3)' }}>
        {list.error ? <span style={{ color: 'var(--red)' }}>{list.error}</span> : !list.data ? '⏳ Đang tải...' : <>Hiển thị {total ? start + 1 : 0}–{Math.min(start + KOC_PER_PAGE, total)} trong {fmtNum(total)} kết quả</>}
      </div>
      {filters.view === 'grid' ? <KocGrid rows={rows} /> : <KocTable rows={rows} start={start} selected={selected} onSelect={onSelect} />}
      <Pagination current={current} total={pages} onChange={(page) => setFilters({ page })} />
    </>
  );
}

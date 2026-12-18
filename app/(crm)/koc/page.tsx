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
import { CATEGORIES, INFLUENCER_TYPES, KOC_PER_PAGE } from '@/lib/constants';
import { feeFilters } from '@/lib/fee';
import { fmtNum } from '@/lib/format';
import { errorText, send } from '@/lib/api-client';
import type { Koc, KocFilters, KocStats } from '@/lib/types';
import { useApi } from '@/lib/use-api';

export default function KocPage() {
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

  const query = new URLSearchParams({ search, platform: filters.platform, status: filters.status, type: filters.type, category: filters.category, fee: filters.fee, kind: filters.kind, worked: filters.worked, page: String(filters.page) });
  const list = useApi<{ rows: Koc[]; total: number; page: number }>(`/koc?${query}`, kocVersion);
  const stats = useApi<KocStats>('/stats', kocVersion).data;
  const dups = useApi<{ count: number }>(user?.role === 'admin' ? '/koc/duplicates' : '', kocVersion);

  const total = list.data?.total || 0;
  const current = list.data?.page || 1;
  const pages = Math.ceil(total / KOC_PER_PAGE);
  const start = (current - 1) * KOC_PER_PAGE;
  const rows = list.data?.rows || [];
  const byType = stats?.byType || {};
  const set = (patch: Partial<KocFilters>) => setFilters({ ...patch, page: 1 });

  return (
    <>
      <div className="page-header">
        <h1>Database KOC</h1>
        <p>{fmtNum(stats?.total)} KOC trong hệ thống · Supabase</p>
      </div>
      <div className="filter-bar">
        <input type="text" placeholder="🔍 Tìm tên, link..." style={{ width: 220 }} value={filters.search} onChange={(e) => set({ search: e.target.value })} />
        <select value={filters.platform} onChange={(e) => set({ platform: e.target.value })}>
          <option value="">Tất cả platform</option>
          <option value="tiktok">🎵 TikTok</option>
          <option value="threads">🧵 Threads</option>
          <option value="instagram">📸 Instagram</option>
          <option value="youtube">▶ YouTube</option>
          <option value="facebook">👥 Facebook</option>
        </select>
        <select value={filters.status} onChange={(e) => set({ status: e.target.value })}>
          <option value="">Tất cả trạng thái</option>
          <option value="active">✅ Active</option>
          <option value="pending">⏳ Pending</option>
          <option value="data_only">📋 Data only</option>
          <option value="blacklisted">🚫 Blacklist</option>
        </select>
        <select value={filters.type} onChange={(e) => set({ type: e.target.value })}>
          <option value="">Tất cả loại</option>
          <option value="influencer">⭐ Influencer ({INFLUENCER_TYPES.reduce((s, t) => s + (byType[t] || 0), 0)})</option>
          <option value="seeding">🌿 Seeding ({byType.seeding || 0})</option>
          <option value="freecast">💜 Freecast Affiliate ({byType.freecast || 0})</option>
          <option value="foreign">✈️ Foreign KOC ({byType.foreign || 0})</option>
          <option value="livestream">📡 Livestream KOC ({byType.livestream || 0})</option>
          <option value="model">👑 Hoa hậu / Model ({byType.model || 0})</option>
          <option value="Model Shooting">📸 Model Shooting ({stats?.modelShooting || 0})</option>
        </select>
        <select value={filters.category} onChange={(e) => set({ category: e.target.value })}>
          <option value="">Tất cả nhãn</option>
          {[...CATEGORIES.slice(0, -1), 'Game/Streamer', 'Khác'].map((c) => <option key={c} value={c}>{c}</option>)}
        </select>
        <select value={filters.fee} onChange={(e) => set({ fee: e.target.value })}>
          <option value="">Tất cả mức phí</option>
          {feeFilters().map((x) => <option key={x.value} value={x.value}>{x.label}</option>)}
        </select>
        <select value={filters.kind} onChange={(e) => set({ kind: e.target.value })}>
          <option value="">Mọi dạng kênh</option>
          <option value="page">📄 Fanpage / trang Facebook</option>
          <option value="group">👥 Group Facebook</option>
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

'use client';

import { useState } from 'react';
import { useCrm } from '@/components/CrmProvider';
import JobFormModal from '@/components/jobs/JobFormModal';
import JobKocModal from '@/components/jobs/JobKocModal';
import { errorText, send } from '@/lib/api-client';
import { fmtMoney } from '@/lib/format';
import { JOB_STATUS, type Job } from '@/lib/jobs';
import { useApi } from '@/lib/use-api';

export default function JobsPage() {
  const { openModal, toast, user } = useCrm();
  const [version, setVersion] = useState(0);
  const [status, setStatus] = useState('');
  const jobs = useApi<Job[]>('/jobs', version);
  const reload = () => setVersion((v) => v + 1);
  const list = (jobs.data || []).filter((j) => !status || j.status === status);

  async function remove(j: Job) {
    if (!window.confirm(`Xóa job "${j.title}"? Danh sách KOC trong job cũng bị xóa.`)) return;
    try {
      await send('DELETE', `/jobs/${j.id}`);
      toast('🗑️ Đã xóa job', 'green');
      reload();
    } catch (e) {
      toast(errorText(e), 'red');
    }
  }

  return (
    <>
      <div className="page-header"><h1>Job Booking</h1><p>{jobs.data?.length || 0} job · nội bộ</p></div>
      <div className="filter-bar">
        <select value={status} onChange={(e) => setStatus(e.target.value)}>
          <option value="">Tất cả trạng thái</option>
          {Object.entries(JOB_STATUS).map(([v, label]) => <option key={v} value={v}>{label}</option>)}
        </select>
        <button className="btn btn-primary btn-sm" style={{ marginLeft: 'auto' }} onClick={() => openModal(<JobFormModal key="new" onSaved={reload} />)}>+ Đăng job</button>
      </div>
      <div className="table-wrap" style={{ padding: '0 24px 24px' }}>
        {jobs.error && <p style={{ color: 'var(--red)' }}>{jobs.error}</p>}
        {jobs.data && !list.length ? <p style={{ color: 'var(--fg3)' }}>Chưa có job nào.</p> : (
          <table>
            <thead><tr><th>Job</th><th>Campaign</th><th>Phí / KOC</th><th>Đã nhận / cần</th><th>Đã mời</th><th>Hạn air</th><th>Trạng thái</th><th>Thao tác</th></tr></thead>
            <tbody>
              {list.map((j) => (
                <tr key={j.id} onClick={() => openModal(<JobKocModal key={j.id} job={j} onSaved={reload} />)}>
                  <td style={{ fontWeight: 600 }}>{j.title}</td>
                  <td>{j.campaign?.name || '—'}</td>
                  <td className="mono">{fmtMoney(j.fee) || '—'}</td>
                  <td className="mono">{j.members?.filter((m) => m.status === 'accepted' || m.status === 'done').length || 0}{j.slots ? ` / ${j.slots}` : ''}</td>
                  <td className="mono">{j.members?.length || 0}</td>
                  <td>{j.deadline || '—'}</td>
                  <td>{JOB_STATUS[j.status]}</td>
                  <td onClick={(e) => e.stopPropagation()} style={{ whiteSpace: 'nowrap' }}>
                    <button className="btn btn-ghost btn-sm" onClick={() => openModal(<JobFormModal key={j.id} job={j} onSaved={reload} />)}>✏️</button>
                    {user?.role === 'admin' && <button className="btn btn-ghost btn-sm" onClick={() => remove(j)}>🗑️</button>}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </>
  );
}

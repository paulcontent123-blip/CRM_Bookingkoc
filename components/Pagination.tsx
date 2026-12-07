export default function Pagination({ current, total, onChange }: { current: number; total: number; onChange: (p: number) => void }) {
  if (total <= 1) return null;
  const range: (number | '…')[] = [];
  for (let i = 1; i <= total; i++) {
    if (i === 1 || i === total || Math.abs(i - current) <= 2) range.push(i);
    else if (range[range.length - 1] !== '…') range.push('…');
  }
  return (
    <div className="pagination">
      <button className="page-btn" disabled={current <= 1} onClick={() => onChange(current - 1)}>‹</button>
      {range.map((p, i) =>
        p === '…' ? (
          <span key={`gap-${i}`} className="page-btn" style={{ cursor: 'default' }}>…</span>
        ) : (
          <button key={p} className={`page-btn${p === current ? ' active' : ''}`} onClick={() => onChange(p)}>{p}</button>
        ),
      )}
      <button className="page-btn" disabled={current >= total} onClick={() => onChange(current + 1)}>›</button>
    </div>
  );
}

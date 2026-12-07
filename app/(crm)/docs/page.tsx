const DOCS = [
  { name: 'BBNT – Jestina (ABLAB 85/2025)', amount: '23,332,320₫' },
  { name: 'BBNT – Phase 3 (SIAM Thailand)', kols: 'Khoa Pug, ABG Tina, Lin Tiêu, Tasee Check...' },
  { name: 'BBNT – Phase 1-2 (SIAM)', kols: 'Cô Gái Có Râu, Xưng Mai, Wanbo, Hồng Sang...' },
];

export default function DocsPage() {
  return (
    <>
      <div className="page-header"><h1>Hợp đồng &amp; BBNT</h1></div>
      <div style={{ padding: '0 24px' }}>
        <div style={{ background: 'var(--bg-alt)', border: '1px solid var(--border)', borderRadius: 12, padding: 20, marginBottom: 16 }}>
          <div style={{ fontWeight: 700, marginBottom: 12 }}>📄 BBNT đã sync</div>
          {DOCS.map((d) => (
            <div key={d.name} style={{ padding: 12, border: '1px solid var(--border)', borderRadius: 8, marginBottom: 8, display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 12 }}>
              <div>
                <div style={{ fontWeight: 600, fontSize: 13 }}>{d.name}</div>
                <div style={{ fontSize: 12, color: 'var(--fg2)', marginTop: 3 }}>{d.kols || ''} {d.amount ? `• ${d.amount}` : ''}</div>
              </div>
              <span className="badge badge-completed">✓ Sync</span>
            </div>
          ))}
        </div>
        <div style={{ background: 'var(--amber-bg)', border: '1px solid var(--amber)', borderRadius: 10, padding: 14, fontSize: 13 }}>
          <strong>⚠️ Lưu ý bảo mật:</strong> BBNT chứa CCCD/CMND không được sync vào CRM. Chỉ lưu STK ngân hàng và thông tin thanh toán.
        </div>
      </div>
    </>
  );
}

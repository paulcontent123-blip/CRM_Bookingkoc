const TEMPLATES = [
  { name: 'Hợp đồng KOC Standard', desc: 'Template booking thông thường với phí cast cố định', icon: '📝' },
  { name: 'Hợp đồng Seeding', desc: 'Template gửi mẫu + review – không phí cast', icon: '🌿' },
  { name: 'Hợp đồng Freecast Affiliate', desc: 'KOC nhận mẫu + hoa hồng theo giao dịch', icon: '💜' },
  { name: 'Biên bản nghiệm thu (BBNT)', desc: 'Template thanh lý hợp đồng sau chiến dịch', icon: '✅' },
  { name: 'NDA / Thỏa thuận bảo mật', desc: 'Non-disclosure agreement cho talent', icon: '🔒' },
];

export default function TemplatesPage() {
  return (
    <>
      <div className="page-header"><h1>Templates</h1></div>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill,minmax(260px,1fr))', gap: 14, padding: '0 24px' }}>
        {TEMPLATES.map((t) => (
          <div key={t.name} className="koc-card">
            <div style={{ fontSize: 28, marginBottom: 10 }}>{t.icon}</div>
            <div style={{ fontWeight: 700, marginBottom: 4 }}>{t.name}</div>
            <div style={{ fontSize: 12, color: 'var(--fg2)' }}>{t.desc}</div>
            <div style={{ marginTop: 12 }}><button className="btn btn-ghost btn-xs">📥 Tải xuống</button></div>
          </div>
        ))}
      </div>
    </>
  );
}

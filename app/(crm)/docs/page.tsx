'use client';

import DocumentsPanel from '@/components/documents/DocumentsPanel';

export default function DocsPage() {
  return (
    <>
      <div className="page-header"><h1>Hợp đồng &amp; BBNT</h1><p>Hợp đồng và biên bản nghiệm thu theo từng KOC, campaign</p></div>
      <div style={{ padding: '0 24px 24px', maxWidth: 900 }}>
        <div style={{ background: 'var(--amber-bg)', border: '1px solid var(--amber)', borderRadius: 10, padding: 12, fontSize: 13, marginBottom: 14 }}>
          <strong>⚠️ Lưu ý bảo mật:</strong> không tải lên file chứa ảnh CCCD/CMND. Chỉ lưu hợp đồng, BBNT và thông tin thanh toán. Thông tin CCCD được đồng bộ từ sheet và chỉ admin xem được ở hồ sơ KOC.
        </div>
        <DocumentsPanel />
      </div>
    </>
  );
}

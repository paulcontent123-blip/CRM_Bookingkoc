'use client';

import DocumentsPanel from '@/components/documents/DocumentsPanel';

export default function TemplatesPage() {
  return (
    <>
      <div className="page-header"><h1>Templates</h1><p>File mẫu hợp đồng, BBNT, NDA. Admin tải lên, mọi người tải về dùng.</p></div>
      <div style={{ padding: '0 24px 24px', maxWidth: 900 }}><DocumentsPanel template /></div>
    </>
  );
}

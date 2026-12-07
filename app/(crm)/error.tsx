'use client';

export default function ErrorPage({ reset }: { error: Error; reset: () => void }) {
  return (
    <div className="page-header">
      <h1>Có lỗi xảy ra</h1>
      <p style={{ marginBottom: 12 }}>Không tải được trang này.</p>
      <button className="btn btn-primary btn-sm" onClick={reset}>Thử lại</button>
    </div>
  );
}

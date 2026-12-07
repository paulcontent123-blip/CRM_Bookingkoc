'use client';

import type { ReactNode } from 'react';
import { useCrm } from './CrmProvider';

export default function Modal({ title, footer, children }: { title: ReactNode; footer?: ReactNode; children: ReactNode }) {
  const { closeModal } = useCrm();
  return (
    <div className="modal-overlay" onMouseDown={(e) => e.target === e.currentTarget && closeModal()}>
      <div className="modal">
        <div className="modal-header">
          <h2>{title}</h2>
          <button className="btn btn-ghost btn-sm" onClick={closeModal}>✕</button>
        </div>
        <div className="modal-body">{children}</div>
        {footer && <div className="modal-footer">{footer}</div>}
      </div>
    </div>
  );
}

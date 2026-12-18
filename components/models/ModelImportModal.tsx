'use client';

import { currencyCode } from '@/lib/market';
import { useState } from 'react';
import { useCrm } from '@/components/CrmProvider';
import Modal from '@/components/Modal';
import { errorText, send } from '@/lib/api-client';
import { parseFollowers } from '@/lib/format';

// Tên cột chấp nhận (chữ thường) → trường dữ liệu.
const COLUMNS: Record<string, string> = {
  'tên': 'name', name: 'name', 'nền tảng': 'platform', platform: 'platform', link: 'channel_url', channel_url: 'channel_url',
  followers: 'followers', 'tương tác': 'engagement', er: 'engagement', 'lĩnh vực': 'niche', niche: 'niche', 'tiền tệ': 'currency', currency: 'currency',
  'giá từ': 'rate_min', rate_min: 'rate_min', 'giá đến': 'rate_max', rate_max: 'rate_max', 'sđt': 'phone', phone: 'phone', email: 'email', contact_email: 'email',
  'khu vực': 'location', location: 'location', 'ảnh': 'photo_url', photo_url: 'photo_url', 'giới thiệu': 'bio', bio: 'bio',
};

/** CSV chuẩn: hỗ trợ ô có dấu ngoặc kép, dấu phẩy và xuống dòng. */
function parseCsv(text: string): string[][] {
  const rows: string[][] = [[]];
  let cell = '', quoted = false;
  const src = text.replace(/^﻿/, '');
  const head = src.split('\n', 1)[0];
  const sep = [';', '\t'].find((d) => head.split(d).length > head.split(',').length) || ',';
  for (let i = 0; i < src.length; i++) {
    const c = src[i];
    if (quoted) {
      if (c === '"' && src[i + 1] === '"') { cell += '"'; i++; }
      else if (c === '"') quoted = false;
      else cell += c;
    } else if (c === '"') quoted = true;
    else if (c === sep) { rows[rows.length - 1].push(cell); cell = ''; }
    else if (c === '\n') { rows[rows.length - 1].push(cell); cell = ''; rows.push([]); }
    else if (c !== '\r') cell += c;
  }
  rows[rows.length - 1].push(cell);
  return rows.filter((r) => r.some((v) => v.trim()));
}

function toModels(text: string) {
  const [head = [], ...body] = parseCsv(text);
  const keys = head.map((h) => COLUMNS[h.trim().toLowerCase()]);
  return body.map((r) => {
    const m: Record<string, unknown> = {};
    keys.forEach((k, i) => {
      const v = r[i]?.trim();
      if (!k || !v) return;
      if (k === 'followers' || k === 'rate_min' || k === 'rate_max') m[k] = parseFollowers(v);
      else if (k === 'currency') m[k] = v.toUpperCase() === 'VND' ? 'VND' : v.toUpperCase() === 'USD' ? 'USD' : currencyCode();
      else if (k === 'platform') m[k] = v.toLowerCase();
      else m[k] = v;
    });
    return m;
  }).filter((m) => m.name);
}

export default function ModelImportModal({ onSaved }: { onSaved: () => void }) {
  const { closeModal, toast } = useCrm();
  const [rows, setRows] = useState<Record<string, unknown>[] | null>(null);
  const [busy, setBusy] = useState(false);

  async function save() {
    setBusy(true);
    try {
      await send('POST', '/models/import', { rows });
      toast(`✅ Đã nhập ${rows!.length} model`, 'green');
      onSaved();
      closeModal();
    } catch (e) {
      toast(errorText(e), 'red');
      setBusy(false);
    }
  }

  return (
    <Modal
      title="⬆️ Nhập model từ file CSV"
      footer={<><button className="btn btn-ghost btn-sm" onClick={closeModal}>Hủy</button><button className="btn btn-primary btn-sm" disabled={busy || !rows?.length || rows.length > 500} onClick={save}>Nhập {rows?.length || 0} model</button></>}
    >
      <p style={{ fontSize: 13, color: 'var(--fg2)', marginBottom: 10 }}>
        Trong Excel chọn <strong>Lưu dưới dạng → CSV UTF-8</strong>. Dòng đầu là tên cột, bắt buộc có <strong>Tên</strong>; tùy chọn: Nền tảng, Link, Followers, Lĩnh vực, Tiền tệ, Giá từ, Giá đến, SĐT, Email, Khu vực. Tối đa 500 dòng mỗi lần. Model nhập vào ở trạng thái Chờ duyệt.
      </p>
      <input type="file" accept=".csv,text/csv" onChange={async (e) => { const f = e.target.files?.[0]; setRows(f ? toModels(await f.text()) : null); }} />
      {rows && <div style={{ marginTop: 10, fontSize: 13 }}>Đọc được {rows.length} model{rows.length > 500 && ' (quá 500, hãy tách file)'}: {rows.slice(0, 5).map((r) => String(r.name)).join(', ')}{rows.length > 5 && '...'}</div>}
    </Modal>
  );
}

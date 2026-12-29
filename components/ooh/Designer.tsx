'use client';

import { useEffect, useRef, useState } from 'react';
import { useCrm } from '@/components/CrmProvider';
import { errorText } from '@/lib/api-client';
import { PRESETS, type Design, type Layer, type OohImage } from '@/lib/ooh';
import { drawDesign, hit, type Box } from './draw';
import { uploadImage } from './upload';

const BLANK: Design = { width: 1080, height: 1350, background: '#ffffff', layers: [] };

/** Khung thiết kế đơn giản: thêm chữ, thêm ảnh, kéo để đặt vị trí, lưu thành ảnh JPG. */
export default function Designer({ adId, images, from, onClose, onSaved }: { adId: string; images: OohImage[]; from?: OohImage; onClose: () => void; onSaved: () => void }) {
  const { toast } = useCrm();
  const [design, setDesign] = useState<Design>(from?.design ?? BLANK);
  const [name, setName] = useState(from?.name.replace(/\.jpg$/i, '') ?? 'Mẫu thiết kế');
  const [picked, setPicked] = useState(-1);
  const [pictures, setPictures] = useState(new Map<string, HTMLImageElement>());
  const [busy, setBusy] = useState(false);
  const canvas = useRef<HTMLCanvasElement>(null);
  const boxes = useRef<(Box | null)[]>([]);
  const drag = useRef<{ i: number; x: number; y: number } | null>(null);
  const layer: Layer | undefined = design.layers[picked];

  // Tải các ảnh đang dùng trong bản thiết kế.
  const used = design.layers.flatMap((l) => (l.type === 'image' ? [l.image] : [])).join(',');
  useEffect(() => {
    for (const id of used.split(',').filter(Boolean)) {
      if (pictures.has(id)) continue;
      const picture = new Image();
      picture.crossOrigin = 'anonymous';
      picture.onload = () => setPictures((m) => new Map(m).set(id, picture));
      picture.onerror = () => toast('Không tải được một ảnh trong mẫu (có thể đã bị xoá).', 'red');
      picture.src = `/api/ooh/images/${id}?cors=1`;
    }
  }, [used, pictures, toast]);

  useEffect(() => {
    const ctx = canvas.current?.getContext('2d');
    if (!ctx) return;
    boxes.current = drawDesign(ctx, design, pictures);
    const b = boxes.current[picked];
    if (b) {
      ctx.strokeStyle = '#2563eb';
      ctx.lineWidth = Math.max(2, design.width / 300);
      ctx.strokeRect(b.x, b.y, b.w, b.h);
    }
  }, [design, pictures, picked]);

  const point = (e: React.PointerEvent) => {
    const r = canvas.current!.getBoundingClientRect();
    return { x: ((e.clientX - r.left) * design.width) / r.width, y: ((e.clientY - r.top) * design.height) / r.height };
  };
  const change = (i: number, p: Partial<Layer>) => setDesign((d) => ({ ...d, layers: d.layers.map((l, n) => (n === i ? ({ ...l, ...p } as Layer) : l)) }));
  const add = (l: Layer) => { setDesign((d) => ({ ...d, layers: [...d.layers, l] })); setPicked(design.layers.length); };
  function move(step: number) {
    const to = picked + step;
    if (to < 0 || to >= design.layers.length) return;
    const layers = [...design.layers];
    [layers[picked], layers[to]] = [layers[to], layers[picked]];
    setDesign({ ...design, layers });
    setPicked(to);
  }

  async function save() {
    if (!name.trim()) return toast('⚠️ Nhập tên mẫu', 'red');
    if (design.layers.some((l) => l.type === 'image' && !pictures.has(l.image))) return toast('⚠️ Có ảnh chưa tải xong', 'red');
    setBusy(true);
    try {
      // Vẽ lại lên khung riêng để ảnh xuất ra không dính viền chọn.
      const out = document.createElement('canvas');
      out.width = design.width;
      out.height = design.height;
      drawDesign(out.getContext('2d')!, design, pictures);
      const blob = await new Promise<Blob>((ok, fail) => out.toBlob((b) => (b ? ok(b) : fail(new Error('Không xuất được ảnh.'))), 'image/jpeg', 0.92));
      await uploadImage(adId, blob, `${name.trim()}.jpg`, design);
      toast('✅ Đã lưu mẫu thiết kế', 'green');
      onSaved();
    } catch (e) {
      toast(errorText(e), 'red');
      setBusy(false);
    }
  }

  const number = (label: string, value: number, set: (v: number) => void, min = -10000) => (
    <label style={{ fontSize: 11 }}>{label}<input type="number" value={Math.round(value)} min={min} onChange={(e) => set(Math.max(min, Number(e.target.value) || 0))} style={{ width: 90 }} /></label>
  );
  const row = { display: 'flex', gap: 8, flexWrap: 'wrap' as const, alignItems: 'flex-end', marginBottom: 10 };

  return (
    <div style={{ background: 'var(--bg-alt)', border: '1px solid var(--border)', borderRadius: 12, padding: 18 }}>
      <div style={row}>
        <strong style={{ flex: 1 }}>🎨 Thiết kế</strong>
        <input value={name} onChange={(e) => setName(e.target.value)} placeholder="Tên mẫu" style={{ width: 200 }} />
        <button className="btn btn-primary btn-sm" disabled={busy} onClick={save}>💾 {busy ? 'Đang lưu...' : from ? 'Lưu thành bản mới' : 'Lưu mẫu'}</button>
        <button className="btn btn-ghost btn-sm" onClick={() => window.confirm('Đóng khung thiết kế? Phần chưa lưu sẽ mất.') && onClose()}>Đóng</button>
      </div>
      <div style={row}>
        <select value="" style={{ width: 150 }} onChange={(e) => { const p = PRESETS[Number(e.target.value)]; if (p) setDesign({ ...design, width: p[1], height: p[2] }); }}>
          <option value="">Cỡ có sẵn...</option>
          {PRESETS.map(([label, w, h], i) => <option key={label} value={i}>{label} {w}×{h}</option>)}
        </select>
        {number('Rộng', design.width, (v) => setDesign({ ...design, width: Math.min(4000, v) }), 100)}
        {number('Cao', design.height, (v) => setDesign({ ...design, height: Math.min(4000, v) }), 100)}
        <label style={{ fontSize: 11 }}>Màu nền<input type="color" value={design.background} onChange={(e) => setDesign({ ...design, background: e.target.value })} style={{ width: 60, height: 32 }} /></label>
        <button className="btn btn-ghost btn-sm" onClick={() => add({ type: 'text', x: design.width / 2, y: design.height / 2, text: 'Nhập chữ', size: Math.round(design.width / 14), color: '#111111', bold: true, align: 'center' })}>+ Chữ</button>
        <select value="" style={{ width: 170 }} onChange={(e) => e.target.value && add({ type: 'image', x: 0, y: 0, w: design.width, image: e.target.value })}>
          <option value="">+ Ảnh...</option>
          {images.map((i) => <option key={i.id} value={i.id}>{i.name}</option>)}
        </select>
      </div>
      {!images.length && <p style={{ fontSize: 12, color: 'var(--fg3)' }}>Muốn chèn ảnh thì tải ảnh từ máy hoặc từ Drive trước.</p>}
      <canvas
        ref={canvas}
        width={design.width}
        height={design.height}
        style={{ maxWidth: '100%', maxHeight: '70vh', border: '1px solid var(--border)', touchAction: 'none', cursor: 'move', display: 'block', margin: '0 auto' }}
        onPointerDown={(e) => {
          const p = point(e);
          const i = hit(boxes.current, p.x, p.y);
          setPicked(i);
          if (i < 0) return;
          drag.current = { i, x: p.x - design.layers[i].x, y: p.y - design.layers[i].y };
          e.currentTarget.setPointerCapture(e.pointerId);
        }}
        onPointerMove={(e) => { if (drag.current) { const p = point(e); change(drag.current.i, { x: Math.round(p.x - drag.current.x), y: Math.round(p.y - drag.current.y) }); } }}
        onPointerUp={() => { drag.current = null; }}
      />
      <p style={{ fontSize: 11, color: 'var(--fg3)', marginTop: 8 }}>Bấm vào chữ hoặc ảnh để chọn, kéo để di chuyển.</p>
      {layer && (
        <div style={{ ...row, marginTop: 10 }}>
          {layer.type === 'text' ? (
            <>
              <textarea value={layer.text} maxLength={500} rows={2} style={{ width: 240 }} onChange={(e) => change(picked, { text: e.target.value })} />
              {number('Cỡ chữ', layer.size, (v) => change(picked, { size: Math.min(1000, v) }), 4)}
              <label style={{ fontSize: 11 }}>Màu<input type="color" value={layer.color} onChange={(e) => change(picked, { color: e.target.value })} style={{ width: 50, height: 32 }} /></label>
              <select value={layer.align} style={{ width: 110 }} onChange={(e) => change(picked, { align: e.target.value as 'left' | 'center' | 'right' })}>
                <option value="left">Canh trái</option><option value="center">Canh giữa</option><option value="right">Canh phải</option>
              </select>
              <button className={`btn btn-sm ${layer.bold ? 'btn-primary' : 'btn-ghost'}`} onClick={() => change(picked, { bold: !layer.bold })}>Đậm</button>
            </>
          ) : number('Độ rộng ảnh', layer.w, (v) => change(picked, { w: Math.min(10000, v) }), 1)}
          {number('X', layer.x, (v) => change(picked, { x: v }))}
          {number('Y', layer.y, (v) => change(picked, { y: v }))}
          <button className="btn btn-ghost btn-sm" title="Đưa lên trên" onClick={() => move(1)}>⬆</button>
          <button className="btn btn-ghost btn-sm" title="Đưa xuống dưới" onClick={() => move(-1)}>⬇</button>
          <button className="btn btn-danger btn-sm" onClick={() => { setDesign({ ...design, layers: design.layers.filter((_, n) => n !== picked) }); setPicked(-1); }}>Xoá lớp</button>
        </div>
      )}
    </div>
  );
}

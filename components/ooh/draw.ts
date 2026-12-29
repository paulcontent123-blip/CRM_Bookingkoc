import type { Design, Layer } from '@/lib/ooh';

export interface Box { x: number; y: number; w: number; h: number }
type Ctx = Pick<CanvasRenderingContext2D, 'fillRect' | 'fillText' | 'measureText' | 'drawImage' | 'fillStyle' | 'font' | 'textAlign' | 'textBaseline'>;
type Picture = CanvasImageSource & { width: number; height: number };

const LINE = 1.2;

/** Vẽ một lớp và trả về khung chiếm chỗ (để bấm chọn, kéo). Ảnh chưa tải xong thì trả null. */
function drawLayer(ctx: Ctx, l: Layer, pictures: Map<string, Picture>): Box | null {
  if (l.type === 'image') {
    const picture = pictures.get(l.image);
    if (!picture) return null;
    const h = (l.w * picture.height) / picture.width;
    ctx.drawImage(picture, l.x, l.y, l.w, h);
    return { x: l.x, y: l.y, w: l.w, h };
  }
  ctx.font = `${l.bold ? 700 : 400} ${l.size}px "Be Vietnam Pro", Arial, sans-serif`;
  ctx.fillStyle = l.color;
  ctx.textAlign = l.align;
  ctx.textBaseline = 'top';
  const lines = l.text.split('\n');
  lines.forEach((t, i) => ctx.fillText(t, l.x, l.y + i * l.size * LINE));
  const w = Math.max(l.size, ...lines.map((t) => ctx.measureText(t).width));
  const x = l.align === 'center' ? l.x - w / 2 : l.align === 'right' ? l.x - w : l.x;
  return { x, y: l.y, w, h: lines.length * l.size * LINE };
}

/** Vẽ cả bản thiết kế; trả về khung của từng lớp theo đúng thứ tự. */
export function drawDesign(ctx: Ctx, design: Design, pictures: Map<string, Picture>) {
  ctx.fillStyle = design.background;
  ctx.fillRect(0, 0, design.width, design.height);
  return design.layers.map((l) => drawLayer(ctx, l, pictures));
}

/** Lớp trên cùng nằm dưới con trỏ, -1 nếu không trúng lớp nào. */
export function hit(boxes: (Box | null)[], x: number, y: number) {
  for (let i = boxes.length - 1; i >= 0; i--) {
    const b = boxes[i];
    if (b && x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h) return i;
  }
  return -1;
}

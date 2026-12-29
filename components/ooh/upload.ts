import { send } from '@/lib/api-client';
import type { Design } from '@/lib/ooh';

/** Tải thẳng ảnh lên kho bằng link ký sẵn rồi ghi vào trang quảng cáo. */
export async function uploadImage(adId: string, file: Blob, name: string, design?: Design) {
  const sign = await send<{ path: string; signedUrl: string }>('POST', `/ooh/${adId}/sign`, { mime: file.type });
  const body = new FormData();
  body.append('cacheControl', '3600');
  body.append('', new File([file], 'image', { type: file.type }));
  const up = await fetch(sign.signedUrl, { method: 'PUT', body });
  if (!up.ok) throw new Error('Tải ảnh thất bại (tối đa 10 MB).');
  await send('POST', `/ooh/${adId}/images`, { storage_path: sign.path, name: name.slice(0, 200), design: design ?? null });
}
